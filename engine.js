let maia,
  pending = new Map(),
  seq = 0;
export function human(game, elo, rating) {
  if (!maia) {
    maia = new Worker(new URL("./maia.js", import.meta.url), {
      type: "module",
    });
    maia.onmessage = ({ data }) => pending.get(data.id)?.(data.move);
    maia.onerror = () => {
      for (let callback of pending.values()) callback(null);
      maia.terminate();
      maia = null;
    };
  }
  const id = ++seq;
  return new Promise((resolve) => {
    const done = (m) => {
      pending.delete(id);
      clearTimeout(timer);
      resolve(m);
    };
    const timer = setTimeout(() => done(null), 12000);
    pending.set(id, done);
    maia.postMessage({
      id,
      elo,
      rating,
      board: game.board().flat(),
      turn: game.turn(),
      moves: game.moves({ verbose: true }).map((m) => m.lan),
    });
  });
}
export function fish(game, depth, level, lines, callback) {
  const worker = new Worker("/stockfish-19-lite-single.js");
  let analysis = [];
  worker.onmessage = ({ data }) => {
    if (data === "uciok") {
      for (const [name, val] of [
        ["Skill Level", level],
        ["MultiPV", lines],
        ["Hash", 16],
      ])
        worker.postMessage("setoption name " + name + " value " + val);
      worker.postMessage("position fen " + game.fen());
      worker.postMessage(
        "go depth " + depth + " movetime " + (level === 20 ? 3500 : 1500),
      );
    }
    let m = data.match(/multipv (\d+) score (cp|mate) (-?\d+).* pv (.+)/);
    if (m)
      analysis[m[1] - 1] = {
        score: m[2] === "mate" ? "M" + m[3] : (+m[3] / 100).toFixed(2),
        moves: m[4].trim().split(" "),
      };
    if (data.startsWith("bestmove")) {
      worker.terminate();
      callback(data.split(" ")[1], analysis);
    }
  };
  worker.onerror = () => {
    worker.terminate();
    callback(null, []);
  };
  worker.postMessage("uci");
  return () => worker.terminate();
}
