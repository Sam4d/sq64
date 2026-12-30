import { useEffect, useState, useRef, useMemo } from "react";
import { human } from "./engine.js";

// Batch five hypotheses for one position at a time in the ONNX worker.
// Reuse results across quick/deep reviews without competing with live play.
export function usePerformance(history, rows, visible, data) {
  const memo = useRef(new Map());
  const pending = useRef(0);
  const [scores, update] = useState({});
  const [failed, fail] = useState(false);
  const eligible = useMemo(() => {
    const count = { w: 0, b: 0 };
    for (const row of rows)
      if (row.label && row.label !== "Book" && row.label !== "Forced")
        count[row.color]++;
    return count;
  }, [rows]);
  const finished = rows.length === history.length;
  useEffect(() => {
    if (!visible || !finished || rows.at(-1)?.error) return;
    let stale = false;
    async function run() {
      function publish() {
        if (pending.current) {
          update(Object.fromEntries(memo.current));
          pending.current = 0;
        }
      }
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
        if (eligible[m.color] < 6) continue;
        const opp = data.stored && data.side === m.color ? data.elo : null;
        const sample = await human(m.before, null, opp, m.lan);
        if (stale) return;
        if (!Array.isArray(sample) || !sample.every(Number.isFinite)) {
          publish();
          fail(true);
          return;
        }
        memo.current.set(i, sample);
        if (++pending.current === 4) publish();
      }
      if (!stale) publish();
    }
    run();
    return () => {
      stale = true;
    };
  }, [visible, finished, rows, history, data]);
  const target =
    (eligible.w >= 6 ? eligible.w : 0) + (eligible.b >= 6 ? eligible.b : 0);
  return {
    scores,
    failed,
    remaining: Math.max(0, target - Object.keys(scores).length),
  };
}
