import { playUci } from "./coordinates.js";
import React from "react";
import { Lightbulb, ArrowRight, RotateCcw } from "lucide-react";
import { Select } from "./Settings";
import { getPack, packCount, packFor, choosePuzzle } from "./puzzleBank.js";
import { sides, read, write } from "./rules";
import { Chess } from "chess.js";
export function personalPuzzles(games) {
  const items = [];
  for (const g of games) {
    if (!g.rows?.length) continue;

    for (const [i, r] of g.rows.entries()) {
      if (!r?.lan) break;
      if (r.color === g.side && r.loss > 0.075 && r.best && r.best !== r.lan)
        items.push([
          // Older backups lack puzzleFen. Replay only the selected puzzle.
          r.puzzleFen ??
            (() => {
              const board = new Chess(g.base);
              for (let n = 0; n < i; n++) playUci(board, g.rows[n].lan);
              return board.fen();
            }),
          r.best,
          null,
          r.label + " · " + g.opponent,
          "game-" + g.id + "-" + i,
          r.baseline,
        ]);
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
  "quietMove",
  "defensiveMove",
  "kingsideAttack",
  "queensideAttack",
  "mateIn3",
  "advancedPawn",
  "promotion",
  "attraction",
  "deflection",
  "discoveredCheck",
  "clearance",
  "exposedKing",
  "zugzwang",
  "pawnEndgame",
  "bishopEndgame",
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
  loading,
  error,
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
              <button
                className="secondary"
                disabled={auto || loading}
                onClick={hintMe}
              >
                <Lightbulb />
                {hint ? hintLabel : "Hint"}
              </button>
            )}
            <button
              className="primary"
              disabled={loading}
              onClick={() => nextPuzzle()}
            >
              {loading ? "Loading…" : "Next puzzle"} <ArrowRight />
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
      ) : loading ? (
        "Loading…"
      ) : null}
      {error && (
        <button role="alert" onClick={() => nextPuzzle()}>
          {error} · Retry
        </button>
      )}
    </>
  );
}

export function usePuzzlePicker({
  theme,
  rating,
  personal,
  missed,
  due,
  task,
  review,
  seen,
  reset,
  puzzle,
  shared,
}) {
  const [loading, wait] = React.useState(false),
    [error, fail] = React.useState("");
  const token = React.useRef(0);
  const own = React.useMemo(
    () => new Map(personal.map((row) => [row[4], row])),
    [personal],
  );
  const repeats = React.useMemo(() => new Set(seen), [seen]);
  React.useEffect(() => {
    if (puzzle && !task) {
      const id = shared.current.get("puzzle");
      shared.current.delete("puzzle");
      nextPuzzle(
        theme === "My mistakes" && !personal.length ? "All themes" : theme,
        rating,
        false,
        id,
      );
    }
    return () => {
      token.current++;
    };
  }, [puzzle, task]);
  async function nextPuzzle(t = theme, r = rating, retry = false, sharedId) {
    const ticket = ++token.current;
    wait(true);
    fail("");
    try {
      const queue = retry ? missed : t === "All themes" ? due : [];

      const available = (id) => !id.startsWith("game-") || own.has(id);
      const id =
        sharedId ||
        queue.find((id) => id !== task?.id && available(id)) ||
        (retry && queue.find(available));
      if (id) {
        const item =
          own.get(id) ??
          (await getPack(packFor(id))).find((row) => row[4] === id);
        if (ticket !== token.current) return;
        if (item) {
          if (missed.includes(id))
            review([...missed.filter((k) => k !== id), id]);
          loadPuzzle(item);
          return;
        }
      }
      const turn =
        Math.abs(Math.trunc(read("puzzleBatch", 0))) % (12 * packCount);
      const pack = Math.floor(turn / 12) % packCount;
      let item;
      if (t === "My mistakes")
        item = choosePuzzle(personal, "All themes", r, repeats, task?.id);
      else {
        let rows;
        try {
          rows = await getPack(pack);
        } catch {
          // Stay playable offline when the next pack hasn't been downloaded yet.
          rows = await getPack((pack + packCount - 1) % packCount).catch(() =>
            getPack(0),
          );
        }
        if (ticket !== token.current) return;
        item = choosePuzzle(rows, t, r, repeats, task?.id);
        if (item) write("puzzleBatch", (turn + 1) % (12 * packCount));
      }
      if (!item) throw Error();
      loadPuzzle(item);
    } catch {
      if (ticket === token.current) fail("Puzzle unavailable");
    } finally {
      if (ticket === token.current) wait(false);
    }
  }
  function loadPuzzle([f, m, level, tags, id, baseline]) {
    if (level === null) {
      if (typeof f === "function") f = f();
      const g = new Chess(f);
      reset(f, g.turn(), { line: [m], id, tags, baseline, personal: true });
      return;
    }
    let [first, ...line] = m.split(" "),
      g = new Chess(f);
    const firstMove = playUci(g, first);
    reset(firstMove.after, g.turn(), {
      line,
      id,
      level,
      tags,
      first: firstMove.san,
    });
  }
  return { nextPuzzle, loading, error };
}
