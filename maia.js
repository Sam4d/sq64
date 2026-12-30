import { Chess } from "chess.js";
import { preferences } from "./styles.js";
import { policy, temperature, bands } from "./strength.js";
import * as ort from "onnxruntime-web/wasm";
import wasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { wasm: new URL(wasm, self.location.href).href };
let session;
async function load() {
  const res = await fetch("/maia3-5m.fp16.onnx");
  if (!res.ok) throw Error("Maia download failed");
  const total = Number(res.headers.get("content-length"));
  const reader = res.body.getReader();
  const bytes =
    total && !res.headers.get("content-encoding")
      ? new Uint8Array(total)
      : null;
  const parts = [];
  let received = 0,
    last = -1;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (bytes) bytes.set(value, received);
    else parts.push(value);
    received += value.length;
    const pct = bytes
      ? Math.min(100, Math.floor((received * 20) / total) * 5)
      : 0;
    if (pct !== last) {
      last = pct;
      self.postMessage({ progress: pct });
    }
  }
  const model = await ort.InferenceSession.create(
    bytes ?? new Uint8Array(await new Blob(parts).arrayBuffer()),
  );
  self.postMessage({ ready: true });
  return model;
}
self.onmessage = async ({ data: { id, elo, rating, fen, warm, observed } }) => {
  try {
    session ??= load();
    if (warm) {
      await session;
      return;
    }
    const game = new Chess(fen);
    const legal = game.moves({ verbose: true });
    const moves = legal.map((m) => m.lan);
    const turn = game.turn();

    const style = observed ? null : preferences(game, elo, legal);
    const index = (s) =>
      s.charCodeAt(0) - 97 + 8 * (turn === "w" ? s[1] - 1 : 8 - s[1]);
    const tokens = new Float32Array(768);
    for (const rank of game.board())
      for (const p of rank)
        if (p)
          tokens[
            index(p.square) * 12 +
              "pnbrqk".indexOf(p.type) +
              (p.color === turn ? 0 : 6)
          ] = 1;
    const elos = observed ? bands : [elo],
      n = elos.length;
    const batch = n === 1 ? tokens : new Float32Array(n * 768);
    if (n > 1) for (let i = 0; i < n; i++) batch.set(tokens, i * 768);
    const { logits_move } = await (
      await session
    ).run({
      tokens: new ort.Tensor("float32", batch, [n, 64, 12]),
      elo_self: new ort.Tensor("float32", elos, [n]),
      elo_oppo: new ort.Tensor(
        "float32",
        elos.map((v) => (observed ? (rating ?? v) : rating)),
        [n],
      ),
    });
    // Each Elo band has the same 4,352 policy slots. Gather only
    // legal moves, with a separate file-to-file plane for promotions.
    const slots = legal.map(({ from, to, promotion }) =>
      promotion
        ? 4096 +
          32 * (index(from) % 8) +
          4 * (index(to) % 8) +
          "qrbn".indexOf(promotion)
        : 64 * index(from) + index(to),
    );
    const scores = logits_move.data;
    if (observed) {
      const idx = moves.indexOf(observed);
      const likelihood = elos.map((_, i) =>
        Math.log(
          0.98 * policy(slots.map((slot) => scores[i * 4352 + slot]))[idx] +
            0.02 / moves.length,
        ),
      );
      self.postMessage({ id, likelihood });
      return;
    }
    const weights = policy(
      slots.map((slot, i) => scores[slot] + (style[moves[i]] || 0)),
      temperature(elo),
    );
    let x = Math.random();
    self.postMessage({
      id,
      move: moves.find((_, i) => (x -= weights[i]) <= 0) ?? moves.at(-1),
    });
  } catch (error) {
    console.error(error);
    session = null;
    self.postMessage({ failed: true });
    self.postMessage({ id, move: null });
  }
};
