import { playUci } from "./coordinates.js";
import { estimate } from "./strength.js";
import { Chess } from "chess.js";
import { Engine } from "./engine.js";
import { useEffect, useState, useRef } from "react";
const values = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const grades = {
  Brilliant: ["!!", "#26c2a3"],
  Great: ["!", "#4c9aff"],
  Best: ["★", "#7bc646"],
  Excellent: ["✓", "#9ed96b"],
  Good: ["+", "#82a87e"],
  Book: ["▤", "#cca37a"],
  Forced: ["→", "#afbdca"],
  Inaccuracy: ["?!", "#f7c948"],
  Mistake: ["?", "#eb7a1c"],
  Miss: ["×", "#ff7369"],
  Blunder: ["??", "#d92d20"],
};
export const probability = (cp) => 1 / (1 + Math.exp(-cp / 275));
export function grade(m, before, after, opening, i) {
  const g = new Chess(m.after),
    best = before.pv[0],
    top = best === m.lan || m.san.endsWith("#");
  const loss = top
    ? 0
    : Math.max(0, probability(before.cp) - probability(-after.cp));
  const material = g
    .board()
    .flat()
    .reduce((n, p) => n + (p && p.type !== "p" ? values[p.type] : 0), 0);
  const phase =
    material <= 20 ? "Endgame" : i < 20 || opening ? "Opening" : "Middlegame";
  const sacrifice =
    top &&
    !opening &&
    !before.forced &&
    after.cp <= 0 &&
    before.cp < 500 &&
    values[m.piece] >= 3 &&
    values[m.piece] > (values[m.captured] || 0) + 1 &&
    g
      .attackers(m.to, g.turn())
      .some(
        (square) =>
          values[g.get(square).type] < values[m.piece] &&
          g.moves({ square, verbose: true }).some((a) => a.to === m.to),
      );
  const missed = before.cp > 180 && -after.cp < 55 && loss > 0.12;
  const label = m.san.endsWith("#")
    ? "Best"
    : opening && loss <= 0.035
      ? "Book"
      : before.forced
        ? "Forced"
        : sacrifice
          ? "Brilliant"
          : top && before.gap > 140 && Math.abs(before.cp) < 500
            ? "Great"
            : top
              ? "Best"
              : loss > 0.28
                ? "Blunder"
                : missed
                  ? "Miss"
                  : loss > 0.15
                    ? "Mistake"
                    : loss > 0.075
                      ? "Inaccuracy"
                      : loss > 0.035
                        ? "Good"
                        : "Excellent";
  const accuracy = Math.round(100 * Math.exp(-3.6 * loss));
  const board = new Chess(m.before);
  const bestSan = playUci(board, best).san;
  const response = after.pv[0] && playUci(g, after.pv[0]);
  const reply = response?.san;
  let note =
    label === "Book"
      ? "This follows " + opening[1] + "."
      : m.san.endsWith("#")
        ? "Checkmate. The king has no escape."
        : label === "Brilliant"
          ? "A lower-value piece can take, but the position stays sound."
          : label === "Great"
            ? "A precise choice. The next candidate was over a pawn worse."
            : label === "Forced"
              ? "This was the only legal move."
              : top
                ? "Stockfish’s first choice."
                : loss > 0.075
                  ? "Consider " + bestSan + " instead."
                  : "Close to the top choice, " + bestSan + ".";
  if (reply && label !== "Book") {
    const target = {
      p: "pawn",
      n: "knight",
      b: "bishop",
      r: "rook",
      q: "queen",
    }[response.captured];
    note +=
      " " +
      reply +
      (reply.endsWith("#")
        ? " delivers mate."
        : target
          ? " takes the " + target + " on " + response.to + "."
          : reply.endsWith("+")
            ? " gives check."
            : " is the strongest reply I found.");
  }
  return {
    puzzleFen: loss > 0.075 && !top ? m.before : undefined,
    baseline: before.cp,
    reply: response?.lan,
    lan: m.lan,
    color: m.color,
    label,
    phase,
    accuracy,
    loss,
    best,
    bestSan,
    note,
    score: after.cp * (m.color === "w" ? -1 : 1),
    pv: before.pv,
    opening,
  };
}
export function timeline(base, moves, prev = []) {
  let i = 0;
  while (
    i < moves.length &&
    prev[i]?.lan === moves[i] &&
    prev[0].before === base
  )
    i++;
  if (i === moves.length) return prev.length === i ? prev : prev.slice(0, i);
  const g = new Chess(prev[i - 1]?.after || base);
  return [...prev.slice(0, i), ...moves.slice(i).map((m) => playUci(g, m))];
}
// Reuse adjacent evaluations, including when an opponent replies during grading.
export function useGrades(
  history,
  book,
  enabled,
  depth = 11,
  saved,
  delay = 40,
) {
  if (saved?.some((r) => r.baseline == null)) saved = undefined;
  const [rows, setRows] = useState(saved || []);
  const cache = useRef(new Map());
  const computed = useRef(new WeakMap());
  const engine = useRef(null);
  useEffect(() => () => engine.current?.dispose(), []);
  useEffect(() => {
    if (!enabled || !history.length) {
      setRows((old) => (old.length ? [] : old));
      return;
    }
    if (depth === 11 && saved?.length === history.length) {
      setRows(saved);
      return;
    }
    setRows((old) => {
      const diff = old.findIndex((r, i) => r.lan !== history[i]?.lan);
      return diff < 0 ? old : old.slice(0, diff);
    });
    const worker = (engine.current ??= new Engine());
    let stale = false;
    async function evaluate(fen) {
      const id = depth + fen;
      if (cache.current.has(id)) return cache.current.get(id);
      const game = new Chess(fen);

      let data;
      if (game.isGameOver())
        data = { cp: game.isCheckmate() ? -10000 : 0, pv: [] };
      else
        data = await new Promise((resolve) =>
          worker.search(
            fen,
            depth,
            20,
            2,
            depth > 11 ? 570 : 145,
            (best, lines) => {
              if (!best || !lines[0]) return resolve(null);
              resolve({
                cp: lines[0].cp,
                pv: lines[0].moves.slice(0, 6),
                gap: lines[0].cp - (lines[1]?.cp ?? lines[0].cp),
                forced: !lines[1] && game.moves().length === 1,
              });
            },
          ),
        );
      if (data) {
        if (cache.current.size >= 800)
          cache.current.delete(cache.current.keys().next().value);
        cache.current.set(id, data);
      }
      return data;
    }
    async function run() {
      let path = "",
        out = [];
      const inBook = history[0].before === new Chess().fen();
      for (let i = 0; i < history.length && !stale; i++) {
        const m = history[i];
        path += (i ? " " : "") + m.san;
        const opening = inBook && book[path];
        if (depth === 11 && saved?.[i]?.lan === m.lan) {
          out.push(saved[i]);
          continue;
        }
        const cached = computed.current.get(m);
        if (
          cached &&
          cached.depth === depth &&
          cached.row.opening === opening
        ) {
          out.push(cached.row);
          continue;
        }
        let before = await evaluate(m.before);
        if (stale) return;
        let after = await evaluate(m.after);
        if (stale) return;
        if (!before || !after) {
          setRows([...out, { error: true }]);
          return;
        }
        const row = grade(m, before, after, opening, i);
        computed.current.set(m, { depth, row });
        out.push(row);
        if (
          i < history.length - 1 &&
          !cache.current.has(depth + history[i + 1].after)
        )
          setRows([...out]);
      }
      if (!stale) setRows(out);
    }
    // Keep the initial evaluation out of the pointer-up task.
    const timer = setTimeout(run, delay);
    return () => {
      clearTimeout(timer);
      stale = true;
    };
  }, [history, book, enabled, depth, delay]);
  return rows;
}
export function stats(rows) {
  const scored = rows.filter((a) => a.label !== "Forced" && a.label !== "Book");
  if (!scored.length) return ["—", "—"];
  const average =
    scored.reduce((sum, a) => sum + a.accuracy, 0) / scored.length;
  const samples = scored.map((r) => r.sample).filter(Boolean);
  return [average.toFixed(1) + "%", estimate(samples)];
}
