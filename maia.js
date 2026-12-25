import * as ort from "onnxruntime-web/wasm";
import wasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { wasm: new URL(wasm, self.location.href).href };
let session;
self.onmessage = async ({
  data: { id, elo, rating, board, turn, moves, warm },
}) => {
  try {
    session ??= ort.InferenceSession.create("/maia3-5m.fp16.onnx");
    if (warm) {
      await session;
      return;
    }
    const index = (s) =>
      s.charCodeAt(0) - 97 + 8 * (turn === "w" ? s[1] - 1 : 8 - s[1]);
    const tokens = new Float32Array(768);
    for (let p of board)
      if (p)
        tokens[
          index(p.square) * 12 +
            "pnbrqk".indexOf(p.type) +
            (p.color === turn ? 0 : 6)
        ] = 1;
    const scalar = (n) => new ort.Tensor("float32", [n], [1]);
    const { logits_move } = await (
      await session
    ).run({
      tokens: new ort.Tensor("float32", tokens, [1, 64, 12]),
      elo_self: scalar(elo),
      elo_oppo: scalar(rating),
    });
    const logit = (m) =>
      logits_move.data[
        m.length === 5
          ? 4096 +
            32 * (index(m) % 8) +
            4 * (index(m.slice(2)) % 8) +
            "qrbn".indexOf(m[4])
          : 64 * index(m) + index(m.slice(2))
      ];
    const weights = moves.map((m) => Math.exp(logit(m) / (1.25 - elo / 5600)));
    let x = Math.random() * weights.reduce((a, b) => a + b, 0);
    self.postMessage({
      id,
      move: moves.find((_, i) => (x -= weights[i]) <= 0),
    });
  } catch (error) {
    console.error(error);
    session = null;
    self.postMessage({ id, move: null });
  }
};
