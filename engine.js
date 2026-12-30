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
      fen: typeof game === "string" ? game : game.fen(),
    });
  });
}
// Stockfish resolves its WASM URL from the classic worker location hash.
const workerURL = "/stockfish-worker.js#/stockfish-19-lite-single.wasm";
// Keep one warm UCI session per role. Stockfish reports a final bestmove
// even after "stop", so drain that result before starting the latest job.
export class Engine {
  warm() {
    if (this.worker) return;
    const worker = (this.worker = new Worker(workerURL));
    this.options = new Map();
    worker.onerror = () => {
      if (this.worker === worker) this.fail();
    };
    worker.onmessage = ({ data }) => {
      if (this.worker !== worker) return;
      if (data === "uciok") {
        this.ready = true;
        this.option("Hash", 16);
        this.start();
      } else if (data?.analysis && this.current) {
        const done = this.current;
        this.current = null;
        clearTimeout(this.timer);
        if (!done.cancelled) done.callback(data.move, data.analysis);
        this.start();
      }
    };
    this.timer = setTimeout(() => this.fail(), 8000);
    worker.postMessage("uci");
  }
  option(name, value) {
    if (this.options.get(name) === value) return;
    this.worker.postMessage("setoption name " + name + " value " + value);
    this.options.set(name, value);
  }
  start() {
    if (!this.ready || this.current) return;
    clearTimeout(this.timer);
    if (!this.next) return;
    const job = (this.current = this.next);
    this.next = null;
    this.option("UCI_LimitStrength", job.native ? "true" : "false");
    if (job.native) this.option("UCI_Elo", job.native);
    this.option("Skill Level", job.level);
    this.option("MultiPV", job.lines);
    this.worker.postMessage("position fen " + job.fen);
    this.worker.postMessage("go depth " + job.depth + " movetime " + job.ms);
    this.timer = setTimeout(() => this.fail(), job.ms + 8000);
  }
  cancel(job) {
    if (this.next === job) this.next = null;
    if (this.current !== job || job.cancelled) return;
    job.cancelled = true;
    this.worker.postMessage("stop");
    // Recover if a browser build of Stockfish cannot interrupt a search.
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      const next = this.next;
      this.dispose();
      if (next) {
        this.next = next;
        this.warm();
      }
    }, 500);
  }
  search(fen, depth, level, lines, ms, callback, native) {
    if (this.current) this.cancel(this.current);
    const job = { fen, depth, level, lines, ms, callback, native };
    this.next = job;
    this.warm();
    this.start();
    return () => this.cancel(job);
  }
  fail() {
    const job = this.next ?? this.current;
    this.dispose();
    if (job && !job.cancelled) job.callback(null, []);
  }
  dispose() {
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = null;
    this.next = this.current = null;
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
