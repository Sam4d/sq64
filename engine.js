import { preferences } from "./styles.js";
import { stockSettings, novicePick } from "./strength.js";
let maia,
  pending = new Map(),
  seq = 0;
let status = "idle";
const listeners = new Set();
function publish(v) {
  status = v;
  for (const listener of listeners) listener(v);
}
export function trackMaia(listener) {
  listeners.add(listener);
  listener(status);
  return () => listeners.delete(listener);
}
export function warmMaia() {
  if (maia) return;
  publish(0);
  maia = new Worker(new URL("./maia.js", import.meta.url), { type: "module" });
  maia.onmessage = ({ data }) => {
    if (data.progress != null) return publish(data.progress);
    if (data.failed) publish("failed");
    if (data.ready) {
      publish("ready");
      for (const fn of pending.values()) fn.start();
      return;
    }
    pending.get(data.id)?.(data.likelihood ?? data.move);
  };
  maia.onerror = () => {
    publish("failed");
    for (let callback of pending.values()) callback(null);
    maia.terminate();
    maia = null;
  };
  maia.postMessage({ warm: true });
}
export function human(game, elo, rating, observed) {
  warmMaia();
  const id = ++seq;
  return new Promise((resolve) => {
    const done = (m) => {
      pending.delete(id);
      clearTimeout(timer);
      resolve(m);
    };
    let timer = setTimeout(() => done(null), 90000);
    done.start = () => {
      clearTimeout(timer);
      timer = setTimeout(() => done(null), observed ? 15000 : 4000);
    };
    if (status === "ready") done.start();
    pending.set(id, done);
    maia.postMessage({
      id,
      elo,
      rating,
      observed,
      fen: game.fen(),
    });
  });
}
// One reusable engine per role. A cancelled search is discarded with its worker.
export class Engine {
  warm() {
    if (this.worker) return;
    const worker = (this.worker = new Worker("/stockfish-19-lite-single.js"));
    // Loading the script early lets the worker compile WASM while settings are open.
    worker.onerror = () => this.dispose();
  }
  search(fen, depth, level, lines, ms, callback, native) {
    if (this.running) this.dispose();
    let worker = (this.worker ??= new Worker("/stockfish-19-lite-single.js"));
    this.running = true;
    let analysis = [];
    const finish = (move) => {
      clearTimeout(this.timer);
      this.running = false;
      callback(move, analysis);
    };
    const fail = () => {
      this.dispose();
      finish(null);
    };
    this.timer = setTimeout(fail, ms + 8000);
    function go() {
      for (const [name, val] of [
        ["UCI_LimitStrength", native ? "true" : "false"],
        ...(native ? [["UCI_Elo", native]] : []),
        ["Skill Level", level],
        ["MultiPV", lines],
      ])
        worker.postMessage("setoption name " + name + " value " + val);
      worker.postMessage("position fen " + fen);
      worker.postMessage("go depth " + depth + " movetime " + ms);
    }
    worker.onmessage = ({ data }) => {
      if (data === "uciok") {
        this.ready = true;
        worker.postMessage("setoption name Hash value 16");
        go();
      }
      let m = data.match(/multipv (\d+) score (cp|mate) (-?\d+).* pv (.+)/);
      if (m)
        analysis[m[1] - 1] = {
          depth: Number(data.match(/depth (\d+)/)?.[1]),
          cp: m[2] === "mate" ? Math.sign(+m[3]) * 10000 : +m[3],
          score: m[2] === "mate" ? "M" + m[3] : (+m[3] / 100).toFixed(2),
          moves: m[4].trim().split(" "),
        };
      if (data.startsWith("bestmove")) finish(data.split(" ")[1]);
    };
    worker.onerror = fail;
    if (this.ready) go();
    else worker.postMessage("uci");
    return () => {
      if (this.worker === worker && this.running && worker.onerror === fail)
        this.dispose();
    };
  }
  dispose() {
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = null;
    this.running = false;
    this.ready = false;
  }
}
const opponent = new Engine(),
  hints = new Engine();
export function warmOpponent() {
  opponent.warm();
}
export function fish(game, depth, level, lines, callback) {
  return hints.search(game.fen(), depth, level, lines, 750, callback);
}
export function playStock(game, depth, elo, callback, random = Math.random) {
  const config = stockSettings(elo, depth);
  if (random() < config.lapse) {
    callback(novicePick(game, random));
    return;
  }
  return opponent.search(
    game.fen(),
    config.depth,
    20,
    3,
    240,
    (best, lines) => {
      const top = lines[0];
      if (!best || !top || best !== top.moves[0]) return callback(best);
      // Stockfish only compares its top lines. Avoid building verbose SAN
      // moves for every unrelated piece in the position.
      const origins = new Set(
        lines.filter(Boolean).map((l) => l.moves[0].slice(0, 2)),
      );
      const prefs = preferences(
        game,
        elo,
        [...origins].flatMap((square) => game.moves({ square, verbose: true })),
      );
      const score = (a) => a.cp + 35 * (prefs[a.moves[0]] || 0);
      const choice = lines
        .filter(Boolean)
        .sort((a, b) => score(b) - score(a))[0];
      callback(choice.moves[0]);
    },
    config.native,
  );
}

export const withinTolerance = (baseline, reply) =>
  Number.isFinite(reply) &&
  Number.isFinite(baseline) &&
  -reply >= baseline - 35;
