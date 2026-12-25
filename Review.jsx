import React, { useMemo, useState } from "react";
import { Chess } from "chess.js";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  FlipVertical2,
} from "lucide-react";
import Board from "./Board";
import { useGrades, grades, stats, timeline, probability } from "./analysis";
import Saher from "./Saher";
import { cacheReview } from "./archive";
export function Trends({ games }) {
  const mine = games.flatMap((g) =>
    (g.rows || []).filter((r) => r.color === g.side),
  );
  return (
    <div className="trends">
      <b>
        {games.length} games · {mine.length} moves graded
      </b>
      {["Overall", "Opening", "Middlegame", "Endgame"].map((name) => (
        <div key={name} className="row">
          {name}
          <b>
            {
              stats(
                mine.filter((r) => name === "Overall" || r.phase === name),
              )[0]
            }
          </b>
        </div>
      ))}
      <small>Your accuracy across saved games on this device</small>
    </div>
  );
}
export function Badge({ label }) {
  if (!label) return null;
  return (
    <span
      className="grade"
      style={{ background: grades[label][1] }}
      title={label}
    >
      {grades[label][0]}
    </span>
  );
}
export default function Review({ data, book, coords, close }) {
  const history = useMemo(() => timeline(data.base, data.moves), [data]);
  const [index, pick] = useState(0),
    [mode, view] = useState("played"),
    [note, say] = useState(""),
    [flip, reverse] = useState(data.side === "b"),
    [depth, change] = useState(11),
    [step, setStep] = useState(1);
  const rows = useGrades(history, book, true, depth, data.rows),
    m = history[index],
    r = rows[index];
  const ready = r?.label;
  const [reveal, showHint] = useState(false);
  React.useEffect(() => {
    if (
      data.stored &&
      depth === 11 &&
      rows.length === history.length &&
      rows.at(-1)?.label &&
      data.rows?.length !== rows.length
    )
      cacheReview(data, rows).catch(() => {});
  }, [rows, depth, data]);
  function jump(i) {
    showHint(false);
    pick(i);
    view("played");
    say("");
    setStep(1);
  }
  const preview = mode === "line" && ready,
    retry = mode === "retry";
  const game = useMemo(() => {
    const g = new Chess(m.before);
    if (preview) r.pv.slice(0, step).forEach((a) => g.move(a));
    else if (!retry) g.move(m.lan);
    return g;
  }, [m, preview, step, r, retry]);
  React.useEffect(() => {
    const box = document.querySelector(".review .moves");
    if (box) box.scrollTop = (Math.floor(index / 2) - 1) * 44;
  }, [index]);
  function download() {
    const board = new Chess(data.base);
    if (data.stored) {
      const rival = data.engine + " " + data.elo;
      board.header(
        "White",
        data.side === "w" ? "You" : rival,
        "Black",
        data.side === "b" ? "You" : rival,
        "Result",
        data.outcome.startsWith("White wins")
          ? "1-0"
          : data.outcome.startsWith("Black wins")
            ? "0-1"
            : data.outcome === "Draw"
              ? "1/2-1/2"
              : "*",
      );
    }
    for (let i = 0; i < history.length; i++) {
      board.move(history[i].lan);
      if (rows[i]?.label)
        board.setComment(rows[i].label + " · " + rows[i].note);
    }
    const a = document.createElement("a");
    a.download = "sq64-" + data.id + ".pgn";
    a.href = URL.createObjectURL(
      new Blob([board.pgn()], { type: "application/x-chess-pgn" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const chart = rows.filter((a) => a.label);
  const key = chart
    .map((a, i) => (a.loss > 0.075 && a.label !== "Book" ? i : -1))
    .filter((i) => i >= 0);
  const players = ["w", "b"];
  const forSide = (c) => chart.filter((_, i) => history[i].color === c);
  const opening = chart
    .slice(0, index + 1)
    .filter((a) => a.opening)
    .at(-1)?.opening;
  function attempt(move) {
    const a = new Chess(m.before).move(move);
    if (move === r.best || a.san.endsWith("#")) {
      say("Found it! " + a.san + " is correct.");
      view("line");
    } else say(a.san + " is legal. Try another idea or show the line.");
  }
  return (
    <main className="review">
      <section>
        <div className="player">
          <button onClick={close}>
            <ChevronLeft />
            Back
          </button>
          <b>Game review</b>
          <button
            className="clock"
            aria-label="Flip board"
            onClick={() => reverse(!flip)}
          >
            <FlipVertical2 />
          </button>
        </div>
        <Board
          key={index + "-" + mode + flip}
          {...{ game, flip, coords }}
          badge={mode === "played" && ready ? <Badge label={r.label} /> : null}
          enabled={retry && !!ready}
          move={attempt}
          hint={retry && reveal ? r.best : null}
        />
        <div className="player scrub">
          <button
            aria-label="Previous move"
            disabled={!index}
            onClick={() => jump(index - 1)}
          >
            <ChevronLeft />
          </button>
          <input
            type="range"
            aria-label="Review move"
            min="0"
            max={history.length - 1}
            value={index}
            style={{
              "--percent":
                (100 * index) / Math.max(1, history.length - 1) + "%",
            }}
            onChange={(e) => jump(+e.target.value)}
          />
          <button
            aria-label="Next move"
            disabled={index === history.length - 1}
            onClick={() => jump(index + 1)}
          >
            <ChevronRight />
          </button>
        </div>
        <div className="saher">
          <Saher mood={r?.label} />
          <div>
            <b>Saher</b>
            <p>
              {note ||
                (retry
                  ? "Find Stockfish’s choice for " +
                    (m.color === "w" ? "White" : "Black") +
                    "."
                  : r?.note || "Checking this position…")}
            </p>
          </div>
        </div>
      </section>
      <aside>
        <div className="panel">
          <div className="row">
            <h2>
              {m.before.split(" ")[5]}
              {m.color === "w" ? ". " : "… "}
              {m.san} <Badge label={r?.label} /> {r?.label}
            </h2>
            <b>
              {ready
                ? Math.abs(r.score) === 10000
                  ? r.score > 0
                    ? "M · White"
                    : "M · Black"
                  : (r.score / 100).toFixed(2)
                : ""}
            </b>
          </div>
          <small>
            {opening?.[1] || data.engine + " · " + data.elo} · {r?.phase}
          </small>
          {ready && (
            <>
              <div className="row">
                <button
                  onClick={() => {
                    view(retry ? "played" : "retry");
                    say("");
                    showHint(false);
                  }}
                >
                  <RotateCcw />
                  {retry ? "Cancel" : "Retry"}
                </button>
                <button
                  onClick={() => {
                    view("line");
                    setStep(1);
                    say("");
                  }}
                >
                  {retry ? "Show line" : "Best · " + r.bestSan}
                </button>
                {retry ? (
                  <button onClick={() => showHint(!reveal)}>Hint</button>
                ) : (
                  <button
                    onClick={() => jump(key.find((i) => i > index) ?? key[0])}
                    disabled={!key.length}
                  >
                    Key moment
                  </button>
                )}
              </div>
              {preview && (
                <div className="row variation">
                  {game.history().join(" ")}
                  <button
                    onClick={() =>
                      step >= r.pv.length ? jump(index) : setStep(step + 1)
                    }
                  >
                    {step >= r.pv.length ? "Return" : "Next"}
                    <ChevronRight />
                  </button>
                </div>
              )}
            </>
          )}
          <div className="graph">
            {chart.map((a, i) => (
              <button
                key={i}
                title={history[i].san + " · " + a.label}
                onClick={() => jump(i)}
                className={i === index ? "focus" : ""}
              >
                <i style={{ height: probability(a.score) * 100 + "%" }} />
              </button>
            ))}
          </div>
          <div className="row">
            <small>
              {rows.at(-1)?.error
                ? "Engine unavailable"
                : chart.length + " / " + history.length + " moves"}
            </small>
            <button
              onClick={() => {
                change(depth === 11 ? 16 : 11);
                jump(index);
              }}
            >
              {depth === 11 ? "Deeper review" : "Quick review"}
            </button>
          </div>
          <div className="moves">
            {history.map((a, i) => (
              <button
                className={i === index ? "picked" : ""}
                key={i}
                onClick={() => jump(i)}
              >
                {a.color === "w" && <small>{a.before.split(" ")[5]}.</small>}
                {a.san}
                <Badge label={rows[i]?.label} />
              </button>
            ))}
          </div>
        </div>
        <div className="panel summary">
          <div className="row">
            <h2>Performance</h2>
            <button onClick={download}>Save PGN</button>
          </div>
          <div className="stat">
            <b>Phase</b>
            {players.map((c) => (
              <b key={c}>
                {c === "w" ? "White" : "Black"}
                {c === data.side ? " · You" : ""}
              </b>
            ))}
          </div>
          {["Overall", "Opening", "Middlegame", "Endgame"].map((phase) => (
            <div className="stat" key={phase}>
              {phase}
              {players.map((c) => (
                <span key={c}>
                  {stats(
                    forSide(c).filter(
                      (a) => phase === "Overall" || phase === a.phase,
                    ),
                  ).join(" / ")}
                </span>
              ))}
            </div>
          ))}
          <small>
            Accuracy / estimated rating. Ratings need three scored moves. Book
            and forced moves are excluded.
          </small>
          {Object.keys(grades).map((label) => (
            <div key={label} className="stat">
              <span>
                <Badge label={label} /> {label}
              </span>
              {players.map((c) => (
                <button
                  key={c}
                  disabled={!forSide(c).some((a) => a.label === label)}
                  onClick={() => {
                    const ids = chart.flatMap((a, i) =>
                      a.label === label && history[i].color === c ? [i] : [],
                    );
                    jump(ids.find((i) => i > index) ?? ids[0]);
                    window.scrollTo(0, 0);
                  }}
                >
                  {forSide(c).filter((a) => a.label === label).length}
                </button>
              ))}
            </div>
          ))}
          <small>
            Stockfish estimates from White’s perspective. Short searches can
            miss tactics. Ratings are sq64 training estimates.
          </small>
        </div>
      </aside>
    </main>
  );
}
