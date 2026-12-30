import { playUci } from "./coordinates.js";
import React, { useState, useEffect, useRef, useMemo } from "react";
import { Chess } from "chess.js";
import { Engine } from "./engine";
import { scoreText } from "./Evaluation";

export function useStudy(fen, active, depth, lines) {
  const [result, set] = useState(null);
  const cache = useRef(new Map());
  const key = [fen, depth, lines].join("|");
  const worker = useRef(null);
  useEffect(() => {
    if (!active) return;
    worker.current = new Engine();
    return () => worker.current.dispose();
  }, [active]);
  useEffect(() => {
    if (!active || cache.current.has(key)) return;
    let cancel;
    const timer = setTimeout(() => {
      cancel = worker.current.search(fen, depth, 20, lines, 850, (_, rows) => {
        const candidates = rows.filter(Boolean).map(({ cp, moves, depth }) => {
          const board = new Chess(fen);
          const score = board.turn() === "w" ? cp : -cp;
          const path = moves.slice(0, 6);
          return {
            score,
            depth,
            path,
            san: path.map((m) => playUci(board, m).san),
          };
        });
        const value = { key, candidates };
        if (candidates.length) {
          if (cache.current.size >= 64)
            cache.current.delete(cache.current.keys().next().value);
          cache.current.set(key, value);
        }
        set(value);
      });
    }, 130);
    return () => {
      clearTimeout(timer);
      cancel?.();
    };
  }, [active, key]);
  return active
    ? (cache.current.get(key) ?? (result?.key === key ? result : null))
    : null;
}
export function StudyTools({
  result,
  over,
  hint,
  preview,
  lines,
  setLines,
  depth,
  setDepth,
  follow,
  engineOn,
  toggle,
  moves,
  branches,
  restore,
}) {
  const labels = useMemo(
    () =>
      branches.map(({ moves: path, all }) => {
        let i = 0;
        while (i < path.length && path[i] === moves[i]) i++;
        i = Math.min(i, path.length - 1);
        return (
          all[i].before.split(" ")[5] +
          (all[i].color === "w" ? ". " : "… ") +
          all
            .slice(i, i + 4)
            .map((m) => m.san)
            .join(" ")
        );
      }),
    [branches, moves],
  );
  return (
    <div className="candidates">
      <div className="row">
        <button
          type="button"
          role="switch"
          className="engineSwitch"
          aria-checked={engineOn}
          aria-label="Stockfish analysis"
          onClick={toggle}
        >
          <i />
          Stockfish
        </button>
        {engineOn && (
          <>
            <select
              aria-label="Engine lines"
              value={lines}
              onChange={(e) => setLines(+e.target.value)}
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n} line{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
            <select
              aria-label="Depth limit"
              value={depth}
              onChange={(e) => setDepth(+e.target.value)}
            >
              {[8, 12, 14, 16, 20, 24].map((n) => (
                <option key={n} value={n}>
                  Depth {n}
                </option>
              ))}
            </select>
          </>
        )}
      </div>
      {!engineOn ? null : over ? (
        <small>Game over · Step back to try another move</small>
      ) : !result ? (
        <small
          role="status"
          style={{ minHeight: lines * 45 - 1, paddingTop: 12 }}
        >
          Analyzing…
        </small>
      ) : !result.candidates.length ? (
        <small>Engine unavailable</small>
      ) : (
        <>
          {result.candidates.map(({ score, path, san }, i) => (
            <div className="continuation" key={i}>
              <button
                className="scorePreview"
                title={
                  "White’s score at depth " +
                  result.candidates[i].depth +
                  " · Show " +
                  san[0] +
                  " on board"
                }
                aria-pressed={hint === path[0]}
                onClick={() => preview(path[0])}
              >
                {scoreText(score)}
              </button>
              {san.map((s, j) => (
                <button key={j} onClick={() => follow(path.slice(0, j + 1))}>
                  {s}
                </button>
              ))}
            </div>
          ))}
        </>
      )}
      {branches.length > 0 && (
        <div className="branches">
          <small>Other lines</small>
          {labels.map((label, i) => (
            <button key={i} onClick={() => restore(i)}>
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudyExport({ base, game, moves }) {
  const [copy, status] = useState("");
  const fen = game.fen();
  useEffect(() => status(""), [fen]);
  function download() {
    const g = new Chess(base);
    for (const m of moves) g.move(m);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([g.pgn()], { type: "application/x-chess-pgn" }),
    );
    a.download = "rooked-analysis.pgn";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(fen);
            status("Copied");
          } catch {
            status("Select FEN");
          }
        }}
      >
        {copy || "Copy FEN"}
      </button>
      <button onClick={download}>Export PGN</button>

      {copy === "Select FEN" && (
        <input readOnly value={fen} onFocus={(e) => e.target.select()} />
      )}
    </>
  );
}
