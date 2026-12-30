import { playUci } from "./coordinates.js";
import { Badge, Overview } from "./PostGame";
import { soundMove } from "./sound";
import React, { useMemo, useState } from "react";
import { Chess } from "chess.js";
import {
  Download,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  FlipVertical2,
} from "lucide-react";
import { Evaluation, Graph, scoreText } from "./Evaluation";
import { comment } from "./dialogue";
import Board, { PlanTools, usePlan } from "./Board";
import { useGrades, stats, timeline } from "./analysis";
import { catName } from "./Opponent";
import Saher from "./Saher";
import { usePerformance } from "./performance";
import { Engine, withinTolerance } from "./engine";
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
export default function Review({ phone, data, book, coords, close, inert }) {
  const history = useMemo(() => timeline(data.base, data.moves), [data]);
  const [summary, showStats] = useState(!!data.outcome);
  const [index, pick] = useState(data.outcome ? history.length - 1 : 0),
    [mode, view] = useState("played"),
    [note, say] = useState(""),
    [flip, reverse] = useState(data.side === "b"),
    [depth, change] = useState(11),
    [step, setStep] = useState(1);
  const rows = useGrades(history, book, true, depth, data.rows),
    m = history[index],
    r = rows[index];
  const ready = r?.label;
  const { scores, failed, remaining } = usePerformance(
    history,
    rows,
    summary,
    data,
  );
  const [reveal, showHint] = useState(false);
  React.useEffect(() => {
    if (
      data.stored &&
      depth === 11 &&
      rows.length === history.length &&
      rows.at(-1)?.label &&
      (data.rows?.length !== rows.length ||
        data.rows?.some((r) => r.baseline == null))
    )
      cacheReview(data, rows).catch(() => {});
  }, [rows, depth, data]);
  function jump(i) {
    const moved = history[i === index - 1 && !summary ? index : i];
    if (summary) {
      document.querySelector(".review .summary")?.scrollTo(0, 0);
    }
    if (i !== index && moved) soundMove(moved, moved.color === data.side);
    showHint(false);
    if (innerWidth <= 850 || innerHeight <= 610)
      document.querySelector(".review aside")?.scrollTo(0, 0);
    showStats(false);
    pick(i);
    view("played");
    say("");
    setStep(1);
  }
  const preview = mode === "line" && ready,
    retry = mode === "retry";
  const game = useMemo(() => {
    const g = new Chess(m.before);
    if (preview) r.pv.slice(0, step).forEach((a) => playUci(g, a));
    else if (!retry) playUci(g, m.lan);
    return g;
  }, [m, preview, step, r, retry]);
  React.useEffect(() => {
    if (!preview) return;
    const moved = game.history({ verbose: true }).at(-1);
    if (moved) soundMove(moved, moved.color === data.side);
  }, [preview, step]);
  React.useEffect(() => {
    const box = document.querySelector(".review .moves");
    if (box) box.scrollTop = (Math.floor(index / 2) - 1) * 44;
  }, [index, summary]);
  const plan = usePlan(game);
  function download() {
    const board = new Chess(data.base);
    if (data.stored) {
      const rival = (data.opponent || catName(data.elo)) + " " + data.elo;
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
      playUci(board, history[i].lan);
      if (rows[i]?.label)
        board.setComment(rows[i].label + " · " + rows[i].note);
    }
    const a = document.createElement("a");
    a.download = "rooked-" + data.id + ".pgn";
    a.href = URL.createObjectURL(
      new Blob([board.pgn()], { type: "application/x-chess-pgn" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const chart = rows
    .filter((a) => a.label)
    .map((a, i) => ({ ...a, sample: scores[i] }));
  if (data.outcome === "Draw" && chart.length === history.length)
    chart[chart.length - 1] = { ...chart.at(-1), score: 0 };
  const key = chart
    .map((a, i) => (a.loss > 0.075 && a.label !== "Book" ? i : -1))
    .filter((i) => i >= 0);

  const opening = chart
    .slice(0, index + 1)
    .filter((a) => a.opening)
    .at(-1)?.opening;
  const check = React.useRef(new Engine());
  React.useEffect(() => () => check.current.dispose(), [index, mode, depth]);
  React.useEffect(() => {
    function keys(e) {
      if (inert || e.target.matches("input,textarea,select")) return;
      const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (step && history[index + step]) {
        e.preventDefault();
        jump(index + step);
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  function attempt(move) {
    const g = new Chess(m.before),
      a = playUci(g, move);
    check.current.dispose();
    if (move === r.best || a.san.endsWith("#")) {
      say("Found it! " + a.san + " is correct.");
      view("line");
      return;
    }
    soundMove(a);
    const judge = (cp) =>
      say(
        cp == null
          ? "Couldn’t check that one. Try again."
          : withinTolerance(r.baseline, cp)
            ? "Correct! " +
              a.san +
              " works too. The engine’s first choice was " +
              r.bestSan +
              "."
            : a.san + " gives up too much. Try another move.",
      );
    if (g.isGameOver()) return judge(0);
    say("Checking " + a.san + "…");
    check.current.search(
      g.fen(),
      depth,
      20,
      1,
      depth > 11 ? 650 : 300,
      (_, lines) => judge(lines[0]?.cp),
    );
  }
  const evaluation = (
    <Evaluation
      game={game}
      score={r?.score}
      flip={flip}
      live={!!preview || retry}
      draw={
        !preview &&
        !retry &&
        index === history.length - 1 &&
        data.outcome === "Draw"
      }
    />
  );
  const portrait = (
    <div className="saher">
      <Saher mood={r?.label} speech={note || index + "-" + mode} />
      <div className="speechBubble">
        <b>Saher</b>
        <p>
          {note ||
            (retry
              ? "Find Stockfish’s choice for " +
                (m.color === "w" ? "White" : "Black") +
                "."
              : comment(r, m, index, !data.stored || m.color === data.side) ||
                "Checking this position…")}
        </p>
      </div>
    </div>
  );
  return (
    <main className={summary ? "review overview" : "review"} inert={inert}>
      <section>
        {phone && portrait}
        <div className="player">
          <button onClick={close}>
            <ChevronLeft />
            Back
          </button>
          {!phone && <b>Game review</b>}
          <PlanTools plan={plan} />
          <button
            className="clock"
            aria-label="Flip board"
            onClick={() => reverse(!flip)}
          >
            <FlipVertical2 />
          </button>
        </div>
        <div className="frame plain">
          <Board
            plan={plan}
            key={index + "-" + mode + flip}
            {...{ game, flip, coords }}
            badge={
              mode === "played" && ready ? <Badge label={r.label} /> : null
            }
            enabled={retry && !!ready}
            move={attempt}
            hint={
              retry && ready && reveal
                ? r.best.slice(0, reveal === 1 ? 2 : 5)
                : null
            }
          />
          {evaluation}
        </div>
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
      </section>
      <aside className={summary ? "showStats" : ""}>
        {!phone && !summary && portrait}
        <div hidden={summary} className="panel reviewTop">
          <div className="row">
            <h2>
              {m.before.split(" ")[5]}
              {m.color === "w" ? ". " : "… "}
              {m.san} <Badge label={r?.label} /> {r?.label}
            </h2>
            <b>{ready ? scoreText(chart[index].score) : "…"}</b>
          </div>
          <small>
            {opening?.[1] ||
              (data.opponent || catName(data.elo)) + " · " + data.elo}{" "}
            · {r?.phase}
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
                  <button
                    onClick={() => showHint(reveal === 1 ? 2 : reveal ? 0 : 1)}
                  >
                    {reveal === 1 ? "Show move" : reveal ? "Hide hint" : "Hint"}
                  </button>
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
          {!summary && <Graph {...{ chart, history, index, jump }} />}
          <div className="row">
            <small>
              {rows.at(-1)?.error
                ? "Engine unavailable"
                : chart.length + " / " + history.length + " moves"}
            </small>
            <a
              className="studyLink"
              href={"?fen=" + encodeURIComponent(game.fen()) + "#coach"}
              target="_blank"
              rel="noopener"
            >
              Analyze ↗
            </a>
            <button
              onClick={() => {
                change(depth === 11 ? 16 : 11);
                jump(index);
              }}
            >
              {depth === 11 ? "Deeper review" : "Quick review"}
            </button>
          </div>
        </div>
        <div className="tabs">
          {phone && summary && (
            <button aria-label="Back" onClick={close}>
              <ChevronLeft />
            </button>
          )}
          <button
            className={!summary ? "picked" : ""}
            onClick={() => {
              showStats(false);
              document.querySelector(".review aside").scrollTop = 0;
            }}
          >
            Moves
          </button>
          <button
            className={summary ? "picked" : ""}
            onClick={() => {
              showStats(true);
              document.querySelector(".review aside").scrollTop = 0;
            }}
          >
            Performance
          </button>
          <button onClick={download} aria-label="Save PGN" title="Save PGN">
            <Download />
          </button>
        </div>
        <div hidden={summary} className="moves">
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
        <div hidden={!summary} className="panel summary">
          {summary && (
            <Overview
              {...{ data, chart, history, jump, failed, remaining, index }}
              error={rows.at(-1)?.error}
              opening={chart.findLast((r) => r.opening)?.opening?.[1]}
            />
          )}
        </div>
      </aside>
    </main>
  );
}
