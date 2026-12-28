import React, { useContext } from "react";
import {
  Crown,
  ArrowRight,
  ChartNoAxesCombined,
  RotateCcw,
  ArrowLeftRight,
  Trophy,
  Handshake,
  Flag,
} from "lucide-react";
import { PieceSet, pieceUrl } from "./pieces";
import { Opponent, catName } from "./Opponent";
import { stats, grades } from "./analysis";
import { finalWords } from "./dialogue";
import Saher from "./Saher";
import { Graph } from "./Evaluation";

// Badge artwork adapted from ChessKitty, MoveBadgeGlyph.svelte.
// Copyright (C) 2026 ChessKitty Contributors, AGPL-3.0-or-later.
export function Badge({ label }) {
  if (!Object.hasOwn(grades, label)) return null;
  return (
    <img
      src={"/grades/" + label + ".svg"}
      alt={label}
      title={label}
      className={"grade " + label}
      draggable="false"
    />
  );
}

function Players({ data, rows, finished }) {
  const set = useContext(PieceSet);
  const bot =
    ["Play", "Coach"].includes(data.tab) && data.elo >= 200 && data.elo <= 2800;
  const outcome = data.outcome || "";
  const winner = outcome.startsWith("White wins")
    ? "w"
    : outcome.startsWith("Black wins")
      ? "b"
      : "";
  const result =
    winner === "w"
      ? "1 – 0"
      : winner === "b"
        ? "0 – 1"
        : outcome === "Draw"
          ? "½ – ½"
          : "—";
  return (
    <div className="duel">
      {["w", "b"].map((c) => {
        const me = data.side === c;
        const name = me
          ? "You"
          : data.opponent || (bot ? catName(data.elo) : "Opponent");
        return (
          <div className="contender" key={c} data-side={c}>
            <div className={"portraitTile" + (winner === c ? " won" : "")}>
              {bot && !me ? (
                <Opponent elo={data.elo} />
              ) : (
                <img alt="" src={pieceUrl(set, c, "k")} />
              )}
              {winner === c && (
                <Crown aria-label="Winner" fill="currentColor" />
              )}
              <i aria-label={c === "w" ? "White" : "Black"} />
            </div>
            <b title={name}>{name}</b>
            <strong>
              {finished ? stats(rows.filter((r) => r.color === c))[0] : "…"}
            </strong>
          </div>
        );
      })}
      <div className="scoreline">
        <strong>{result}</strong>
        <small>Accuracy</small>
      </div>
    </div>
  );
}

export function ResultCard({ data, name, reason, review, begin, reset }) {
  const Icon = name === "Victory" ? Trophy : name === "Draw" ? Handshake : Flag;
  const own = data.rows.filter((r) => r.color === data.side);
  const finished = data.moves.length === data.rows.length;
  return (
    <>
      <div className="finishHeading">
        <Icon />
        <h2>{name}</h2>
        <small>
          {reason} · {Math.ceil(data.moves.length / 2)} moves
        </small>
      </div>
      <Players data={data} rows={data.rows} finished={finished} />
      {!!data.moves.length && (
        <div className="quickGrades">
          {["Brilliant", "Best", "Mistake", "Blunder"].map((label) => (
            <div key={label}>
              <span>
                <Badge label={label} />
                {finished ? own.filter((r) => r.label === label).length : "…"}
              </span>
              <small>{label}</small>
            </div>
          ))}
        </div>
      )}
      <div className="finishNote">
        <Saher mood={name} />
        <p>{finalWords[name]}</p>
      </div>
      {!!data.moves.length && (
        <button className="primary" onClick={review}>
          <ChartNoAxesCombined />
          Review game
          <ArrowRight />
        </button>
      )}
      <div className="again">
        <button onClick={() => begin(true)}>
          <RotateCcw />
          Rematch
        </button>
        <button onClick={() => reset()}>New game</button>
      </div>
      <button className="swapSide" onClick={() => begin(true, true)}>
        <ArrowLeftRight />
        Swap colours &amp; replay
      </button>
    </>
  );
}

export function Overview({
  data,
  chart,
  history,
  jump,
  failed,
  remaining,
  error,
  opening,
  index,
}) {
  const complete = chart.length === history.length;
  const sides = ["w", "b"].map((c) => chart.filter((r) => r.color === c));
  const worst = chart.reduce(
    (best, r, i) =>
      r.color === data.side &&
      r.loss > 0.075 &&
      r.label !== "Book" &&
      (best < 0 || r.loss > chart[best].loss)
        ? i
        : best,
    -1,
  );
  return (
    <>
      <Players data={data} rows={chart} finished={complete} />
      <div className="trendCaption">
        <b>{opening || "Game evaluation"}</b>
        <small>
          {error
            ? "Engine unavailable"
            : complete
              ? Math.ceil(history.length / 2) + " moves"
              : chart.length + " / " + history.length + " graded"}
        </small>
      </div>
      <Graph chart={chart} history={history} index={-1} jump={jump} />
      <div className="reviewStart">
        <button className="primary" onClick={() => jump(0)}>
          Start review
          <ArrowRight />
        </button>
        {worst >= 0 && (
          <button onClick={() => jump(worst)}>
            <Badge label={chart[worst].label} />
            Key moment
          </button>
        )}
      </div>
      <div className="classTable">
        <div className="classRow">
          <b>White</b>
          <b>Move quality</b>
          <b>Black</b>
        </div>
        {Object.keys(grades).map((label) => {
          const counts = sides.map(
            (list) => list.filter((r) => r.label === label).length,
          );
          function count(k) {
            const c = k === 0 ? "w" : "b";
            const matches = chart.flatMap((a, i) =>
              a.label === label && a.color === c ? [i] : [],
            );
            const target = matches.find((i) => i > index) ?? matches[0];
            return (
              <button
                disabled={!counts[k]}
                aria-label={
                  (k === 0 ? "White " : "Black ") +
                  label +
                  " moves, " +
                  counts[k]
                }
                onClick={() => jump(target)}
              >
                {counts[k] || (complete ? 0 : "–")}
              </button>
            );
          }
          return (
            <div
              className={"classRow" + (counts.some(Boolean) ? "" : " unused")}
              key={label}
            >
              {count(0)}
              <span>
                <Badge label={label} />
                {label}
              </span>
              {count(1)}
            </div>
          );
        })}
      </div>
      <div className="phaseTable">
        <div className="stat">
          <b>Game rating</b>
          <b>White</b>
          <b>Black</b>
        </div>
        {["Overall", "Opening", "Middlegame", "Endgame"].map((phase) => (
          <div className="stat" key={phase}>
            {phase}
            {sides.map((list, k) => {
              const [accuracy, estimate] = stats(
                list.filter((a) => phase === "Overall" || phase === a.phase),
              );
              return (
                <span key={k}>
                  <b>{estimate}</b>
                  <small>{accuracy}</small>
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <small>
        Maia rating estimates and Stockfish accuracy exclude book and forced
        moves.{" "}
        {failed
          ? "Rating model unavailable."
          : remaining
            ? "Comparing moves… " + remaining + " left."
            : "A dash means there is too little evidence."}
      </small>
    </>
  );
}
