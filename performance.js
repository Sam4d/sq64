import { useEffect, useState, useRef } from "react";
import { Chess } from "chess.js";
import { human } from "./engine.js";

// Batch five hypotheses for one position at a time in the ONNX worker.
// Reuse results across quick/deep reviews without competing with live play.
export function usePerformance(history, rows, visible, data) {
  const memo = useRef(new Map());
  const [scores, update] = useState({});
  const [failed, fail] = useState(false);
  const eligible = rows.filter(
    (r) => r.label && r.label !== "Book" && r.label !== "Forced",
  );
  const finished = rows.length === history.length;
  useEffect(() => {
    if (!visible || !finished || rows.at(-1)?.error) return;
    let stale = false;
    async function run() {
      for (let i = 0; i < history.length && !stale; i++) {
        const row = rows[i],
          m = history[i];
        if (
          !row.label ||
          row.label === "Book" ||
          row.label === "Forced" ||
          memo.current.has(i)
        )
          continue;
        if (eligible.filter((a) => a.color === m.color).length < 6) continue;
        const opp = data.stored && data.side === m.color ? data.elo : null;
        const sample = await human(new Chess(m.before), null, opp, m.lan);
        if (stale) return;
        if (!Array.isArray(sample) || !sample.every(Number.isFinite)) {
          fail(true);
          return;
        }
        memo.current.set(i, sample);
        update(Object.fromEntries(memo.current));
      }
    }
    run();
    return () => {
      stale = true;
    };
  }, [visible, finished, rows, history, data]);
  const target = eligible.filter(
    (r) => eligible.filter((a) => a.color === r.color).length >= 6,
  ).length;
  return {
    scores,
    failed,
    remaining: Math.max(0, target - Object.keys(scores).length),
  };
}
