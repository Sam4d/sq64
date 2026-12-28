import React, { useState, useEffect, useMemo, useRef } from "react";
import { probability, grades } from "./analysis";
import { Engine } from "./engine";
export function scoreText(cp) {
  if (!Number.isFinite(cp)) return "…";
  if (Math.abs(cp) >= 10000) return cp > 0 ? "M" : "−M";
  return (cp > 0 ? "+" : "") + (cp / 100).toFixed(1);
}
export function Evaluation({ score, game, flip, live = false, draw = false }) {
  const [sample, update] = useState(null);
  const fen = game.fen();
  const previous = useRef(0);
  const analysis = useRef(null);
  useEffect(() => () => analysis.current?.dispose(), []);
  const terminal = useMemo(
    () =>
      game.isCheckmate()
        ? game.turn() === "w"
          ? -10000
          : 10000
        : game.isDraw()
          ? 0
          : null,
    [game],
  );
  useEffect(() => {
    if (!live || terminal !== null) return;
    const engine = (analysis.current ??= new Engine());
    let cancel;
    const timer = setTimeout(
      () =>
        (cancel = engine.search(fen, 12, 20, 1, 210, (_, lines) => {
          if (lines[0])
            update({ fen, cp: lines[0].cp * (game.turn() === "w" ? 1 : -1) });
        })),
      100,
    );
    return () => {
      clearTimeout(timer);
      cancel?.();
    };
  }, [live, fen]);
  const cp = draw
    ? 0
    : (terminal ?? (live ? (sample?.fen === fen ? sample.cp : null) : score));
  useEffect(() => {
    if (Number.isFinite(cp)) previous.current = cp;
  }, [cp]);
  const current = cp ?? previous.current;
  const pct = 100 * probability(current);
  const right = flip ? current >= 0 : current < 0;
  return (
    <div
      className={"eval " + (flip ? "reversed" : "")}
      aria-label={"White evaluation " + scoreText(cp)}
      title={"White evaluation " + scoreText(cp)}
    >
      <div style={{ transform: "scaleX(" + pct / 100 + ")" }} />
      <span
        style={{
          [right ? "right" : "left"]: "7px",
          color: current < 0 ? "#fff" : "#151515",
        }}
      >
        {scoreText(cp)}
      </span>
    </div>
  );
}
export function Graph({ chart, history, index, jump }) {
  const [hover, point] = useState(null);
  const count = chart.length;
  const x = (i) => (100 * (i + 0.5)) / count,
    y = (i) => 100 - 100 * probability(chart[i].score);
  const path = count
    ? "M0 " +
      y(0) +
      chart.map((_, i) => "L" + x(i) + " " + y(i)).join("") +
      "L100 " +
      y(count - 1)
    : "";
  const focus = hover ?? index;
  return (
    <div className="graph" onPointerLeave={() => point(null)}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={path ? path + " V100 H0 Z" : ""} fill="#d8dce2" />
        <path
          d="M0 50 H100"
          stroke="#848994"
          strokeDasharray="4 3"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={path}
          fill="none"
          stroke="#fafafa"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {chart.map((a, i) => (
        <button
          key={i}
          aria-label={history[i].san + " " + a.label + " " + scoreText(a.score)}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") point(i);
          }}
          onClick={() => jump(i)}
          className={index === i ? "focus" : ""}
        >
          {((a.loss > 0.075 && a.label !== "Book") ||
            ["Brilliant", "Great"].includes(a.label)) && (
            <i
              style={{
                top: Math.max(7, Math.min(93, y(i))) + "%",
                background: grades[a.label]?.[1],
              }}
            />
          )}
        </button>
      ))}
      {chart[focus] && (
        <output style={{ left: Math.min(86, Math.max(14, x(focus))) + "%" }}>
          {history[focus].san} {scoreText(chart[focus].score)}
        </output>
      )}
    </div>
  );
}
