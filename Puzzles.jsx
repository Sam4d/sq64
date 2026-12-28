import React from "react";
import { Lightbulb, ArrowRight, RotateCcw } from "lucide-react";
import { Select } from "./Settings";
import { sides } from "./rules";
import { Chess } from "chess.js";
export function personalPuzzles(games) {
  const items = [];
  for (const g of games) {
    if (!g.rows?.length) continue;
    const board = new Chess(g.base);
    for (const [i, r] of g.rows.entries()) {
      if (!r?.lan) break;
      if (r.color === g.side && r.loss > 0.075 && r.best && r.best !== r.lan)
        items.push([
          board.fen(),
          r.best,
          null,
          r.label + " · " + g.opponent,
          "game-" + g.id + "-" + i,
          r.baseline,
        ]);
      board.move(r.lan);
    }
  }
  return items;
}
const themes = [
  "All themes",
  "My mistakes",
  "hangingPiece",
  "backRankMate",
  "fork",
  "pin",
  "skewer",
  "discoveredAttack",
  "mateIn1",
  "mateIn2",
  "sacrifice",
  "opening",
  "middlegame",
  "endgame",
  "rookEndgame",
];
export function PuzzlePanel({
  planTools,
  rating,
  theme,
  filter,
  nextPuzzle,
  task,
  solved,
  side,
  history,
  auto,
  hintMe,
  hint,
  hintLabel,
  missed,
  due,
  personal,
  today,
  session,
  failed,
}) {
  return (
    <>
      <div className="row puzzleTitle">
        <h2 className={session ? "dailyCount" : ""}>
          {session
            ? today.length >= 3
              ? "Daily goal met"
              : "Daily · " + today.length + " / 3"
            : "Puzzles"}
        </h2>
        <strong>
          {planTools
            ? rating.toLocaleString() + " Elo"
            : "You · " + rating + " Elo"}
        </strong>
        {planTools}
      </div>
      {task && (
        <div className="row puzzleLevel">
          <b>
            {solved
              ? failed
                ? "Completed with help"
                : "Solved"
              : sides[side] + " to move"}
          </b>
          <span>
            {task.personal
              ? "Game review · Unrated"
              : "Puzzle · " + task.level + " Elo"}
          </span>
        </div>
      )}
      {planTools && task && (
        <progress
          className="lineProgress"
          value={Math.ceil(history.length / 2)}
          max={Math.ceil(task.line.length / 2)}
          aria-label="Puzzle moves completed"
        />
      )}
      <Select
        aria-label="Puzzle theme"
        value={theme}
        onChange={(e) => {
          filter(e.target.value);
          nextPuzzle(e.target.value);
        }}
      >
        {themes.map((t) => (
          <option
            key={t}
            value={t}
            disabled={t === "My mistakes" && !personal.length}
          >
            {t === "My mistakes"
              ? t + " (" + personal.length + ")"
              : t === "hangingPiece"
                ? "Hanging pieces"
                : t === "backRankMate"
                  ? "Back-rank mates"
                  : t.replace(/([A-Z0-9])/g, " $1").trim()}
          </option>
        ))}
      </Select>
      {task ? (
        <>
          <small>
            {task.personal
              ? task.tags
              : "Last move · " + (history.at(-1) || task.first)}
            {solved && !task.personal ? " · " + task.tags : ""}
          </small>
          <div className="row practiceBtns">
            {!solved && (
              <button className="secondary" disabled={auto} onClick={hintMe}>
                <Lightbulb />
                {hint ? hintLabel : "Hint"}
              </button>
            )}
            <button className="primary" onClick={() => nextPuzzle()}>
              Next puzzle <ArrowRight />
            </button>
          </div>
          {!!missed.length && (
            <button
              onClick={() => {
                filter("All themes");
                nextPuzzle("All themes", rating, true);
              }}
            >
              <RotateCcw />
              Retry missed puzzles ({missed.length}) · {due.length} due
            </button>
          )}
        </>
      ) : (
        "Loading…"
      )}
    </>
  );
}

export function puzzlePicker({
  theme,
  rating,
  personal,
  pool,
  missed,
  due,
  candidates,
  task,
  scheduleSet,
  schedule,
  review,
  seen,
  reset,
}) {
  function nextPuzzle(t = theme, r = rating, retry = false, shared) {
    if (shared) {
      loadPuzzle(shared);
      return;
    }
    let choices =
      t === "My mistakes"
        ? personal
        : pool.filter((a) => t === "All themes" || a[3].split(" ").includes(t));
    if (retry || t === "All themes") {
      const queue = retry ? missed : due;
      const next = queue
        .map((id) => candidates.find((a) => a[4] === id))
        .filter(Boolean);
      const item = next.find((a) => a[4] !== task?.id) || (retry && next[0]);
      if (item) {
        if (missed.includes(item[4]))
          review([...missed.filter((id) => id !== item[4]), item[4]]);
        loadPuzzle(item);
        return;
      }
    }
    if (!choices.length) return;
    const ids = new Set(seen);
    let fresh = choices.filter((a) => !ids.has(a[4]) && a[4] !== task?.id);
    if (fresh.length) choices = fresh;
    const item = choices
      .map((a) => [Math.abs((a[2] ?? r) - r) + Math.random() * 180, a])
      .sort((a, b) => a[0] - b[0])[0][1];
    loadPuzzle(item);
  }
  function loadPuzzle([f, m, level, tags, id, baseline]) {
    if (level === null) {
      const g = new Chess(f);
      reset(f, g.turn(), { line: [m], id, tags, baseline, personal: true });
      return;
    }
    let [first, ...line] = m.split(" "),
      g = new Chess(f);
    g.move(first);
    reset(g.fen(), g.turn(), { line, id, level, tags, first: g.history()[0] });
  }
  return nextPuzzle;
}
