import React, { useState, useMemo } from "react";
import { Chess } from "chess.js";
import {
  BookOpen,
  Swords,
  ChessKnight,
  ChessKing,
  Target,
  Flame,
  Check,
  Lightbulb,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Route,
  Plus,
  Search,
  GraduationCap,
} from "lucide-react";
import { courses, contrasts } from "./courses";
import { pieceName } from "./Board";
import { weakness } from "./report";
const tracks = [
  ["Foundations", GraduationCap, [0, 1, 2, 3, 4]],
  ["Openings", BookOpen, [5, 6, 7, 8, 16, 18, 19, 23]],
  ["Tactics", Target, [9, 10, 17, 20]],
  ["Endgames", ChessKing, [11, 12, 13, 21, 22]],
  ["Advanced", Swords, [14, 15]],
];
const drills = [
  ["Queen vs king", "8/6k1/8/8/8/8/3K4/4Q3 w - - 0 1"],
  ["Rook vs king", "8/5k2/8/8/8/8/2K5/7R w - - 0 1"],
  ["King and pawn", "8/4k3/8/4K3/4P3/8/8/8 w - - 0 1"],
  ["Two rooks", "8/8/3k4/8/8/5K2/8/R6R w - - 0 1"],
];
const defaults = [
  "w|Italian Game|e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4",
  "b|Sicilian Defense|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6",
  "w|Queen’s Gambit|d4 d5 c4 e6 Nc3 Nf6 Bg5",
  "b|French Defense|e4 e6 d4 d5 Nc3 Bb4",
];
function parse(entry) {
  const [side, name, path] = entry.split("|"),
    g = new Chess();
  const moves = path.trim().split(/\s+/);
  if (side === "b") g.move(moves.shift());
  const base = g.fen(),
    line = moves.map((m) => g.move(m).lan);
  if (!line.length || !name.trim()) throw Error();
  if (line.length % 2 === 0) line.pop();
  return { side, name, base, line };
}
export function explainAlternative(a, task, i) {
  const after = new Chess(a.after),
    expected = new Chess(a.before).move(task.line[i]);
  if (after.isStalemate())
    return (
      a.san +
      " leaves no legal moves without check. That’s stalemate. Keep one exit open."
    );
  const capture = after
    .moves({ verbose: true })
    .find(
      (m) => m.to === a.to && m.captured && !after.isAttacked(a.to, a.color),
    );
  if (capture)
    return (
      a.san +
      " leaves your " +
      pieceName[a.piece] +
      " loose. They can play " +
      capture.san +
      "."
    );
  if (task.rep)
    return (
      a.san +
      " goes off your line. Recall the " +
      pieceName[expected.piece] +
      " move you prepared."
    );
  if (expected.san.endsWith("#") && !a.san.endsWith("#"))
    return a.san + " leaves a reply. Find a check that shuts every exit.";
  if (expected.isEnPassant())
    return "That lets the pawn escape! An en passant capture is only legal right now.";
  if (expected.san.endsWith("+") && !after.inCheck())
    return (
      a.san +
      " gives them time. Look for a check with your " +
      pieceName[expected.piece] +
      "."
    );
  return (
    a.san +
    " takes a different route. " +
    (contrasts[task.i]?.[i / 2] ??
      "The d-pawn has moved, so c6 and the king are on the same diagonal. Pin the knight now.")
  );
}
export function Catalog({
  lesson,
  done,
  games,
  repertoire,
  saveLines,
  reset,
  today,
  due,
  inert,
  daily,
}) {
  const [section, pick] = useState("All"),
    [query, search] = useState(""),
    [error, warn] = useState("");
  const report = useMemo(() => weakness(games), [games]);
  const show = (t) => section === "All" || section === t;
  const match = (name) =>
    name.toLowerCase().includes(query.trim().toLowerCase());
  function run(entry) {
    try {
      const t = parse(entry);
      reset(t.base, t.side, {
        ...t,
        rep: true,
        note: "Play your prepared moves from memory. I’ll handle the other side.",
      });
    } catch {
      warn("This line needs legal moves from the starting position.");
    }
  }
  return (
    <main className="library" inert={inert}>
      <div className="shelf">
        <div className="row">
          <h1>Courses</h1>
          <b>
            {courses.filter(([n]) => done.includes(n)).length} /{" "}
            {courses.length} lessons
          </b>
        </div>
        <button className="daily" onClick={daily}>
          <Flame />
          <span>
            <b>{today.length >= 3 ? "Daily goal met" : "Today’s practice"}</b>
            <small>
              {Math.min(3, today.length)} / 3 puzzles · {due.length} reviews due
            </small>
          </span>
          <ArrowRight />
        </button>
        <div className="quickLinks">
          <button
            aria-pressed={section === "Repertoire"}
            onClick={() => {
              pick("Repertoire");
              search("");
            }}
          >
            <Route />
            Repertoire
          </button>
          <button
            aria-pressed={section === "Drills"}
            onClick={() => {
              pick("Drills");
              search("");
            }}
          >
            <ChessKing />
            Drills
          </button>
          <button
            onClick={() =>
              document
                .querySelector(".report")
                .scrollIntoView({ block: "start" })
            }
          >
            <Target />
            Report
          </button>
        </div>
        <div className="filters">
          {["All", ...tracks.map((t) => t[0])].map((n) => (
            <button
              key={n}
              aria-pressed={section === n}
              onClick={() => {
                pick(n);
                search("");
              }}
            >
              {n}
            </button>
          ))}
        </div>
        <label className="find">
          <Search />
          <input
            placeholder="Find a lesson or opening"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        {tracks.map(
          ([name, I, indices], idx) =>
            show(name) &&
            indices.some((i) => match(courses[i][0])) && (
              <div key={name}>
                <h2>{name}</h2>
                <div className="tilegrid">
                  {indices
                    .filter((i) => match(courses[i][0]))
                    .map((i) => {
                      const [title, , path] = courses[i],
                        finished = done.includes(title);
                      return (
                        <button
                          key={i}
                          aria-label={title}
                          onClick={() => lesson(i)}
                        >
                          <i className={"shade" + idx}>
                            <I />
                          </i>
                          <span>
                            {title}
                            <small>
                              {finished
                                ? "Completed"
                                : path.includes(" ")
                                  ? Math.ceil(path.split(" ").length / 2) +
                                    " moves"
                                  : "1 move"}
                            </small>
                          </span>
                          {finished ? <Check /> : <ChevronRight />}
                        </button>
                      );
                    })}
                </div>
              </div>
            ),
        )}
        {show("Repertoire") && (
          <div>
            <h2>Opening repertoire</h2>
            <div className="tilegrid">
              {[...defaults, ...repertoire]
                .filter((e) => match(e.split("|")[1] || ""))
                .map((entry) => (
                  <button key={entry} onClick={() => run(entry)}>
                    <i className="shade1">
                      <Route />
                    </i>
                    <span>
                      {entry.split("|")[1]}
                      <small>
                        Train as {entry[0] === "w" ? "White" : "Black"}
                      </small>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
            </div>
            <details>
              <summary>Add your own line</summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = new FormData(e.target);
                  const entry = [
                    form.get("color"),
                    form.get("name").replaceAll("|", ""),
                    form.get("moves"),
                  ].join("|");
                  try {
                    parse(entry);
                    saveLines([...new Set([...repertoire, entry])]);
                    e.target.reset();
                    warn("Line saved.");
                  } catch {
                    warn("Use legal moves without numbers, like e4 e5 Nf3.");
                  }
                }}
              >
                <input name="name" placeholder="Line name" required />
                <select name="color">
                  <option value="w">White</option>
                  <option value="b">Black</option>
                </select>
                <input name="moves" placeholder="e4 e5 Nf3 Nc6 Bc4" required />
                <button>
                  <Plus />
                  Save line
                </button>
              </form>
              {error}
            </details>
          </div>
        )}
        {show("Drills") && (
          <div>
            <h2>Play out an endgame</h2>
            <div className="tilegrid">
              {drills
                .filter(([n]) => match(n))
                .map(([name, f]) => (
                  <button
                    key={name}
                    onClick={() =>
                      reset(f, "w", {
                        name,
                        line: [],
                        drill: true,
                        note: "Finish with checkmate against Stockfish. Careful, stalemate is a draw.",
                      })
                    }
                  >
                    <i className="shade3">
                      <ChessKnight />
                    </i>
                    <span>
                      {name}
                      <small>Against Stockfish</small>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
            </div>
          </div>
        )}
        <div className="report">
          <h2>Weakness report</h2>
          <p>From {report.count} graded moves in saved games</p>
          {report.rows.map(([label, n, tip]) => (
            <div key={label}>
              <b>
                {n} · {label}
              </b>
              <small>{tip}</small>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
export function Lesson({
  task,
  reset,
  solved,
  lesson,
  auto,
  hintMe,
  hint,
  hintLabel,
  outcome,
  base,
  side,
}) {
  return (
    <>
      <button onClick={() => reset()}>
        <ChevronLeft />
        All courses
      </button>
      <h2>{task.name}</h2>
      {task.drill && outcome ? (
        <b>{outcome}</b>
      ) : solved ? (
        <button
          className="primary"
          onClick={() =>
            task.i < courses.length - 1 ? lesson(task.i + 1) : reset()
          }
        >
          Continue <ArrowRight />
        </button>
      ) : (
        <button className="secondary" disabled={auto} onClick={hintMe}>
          <Lightbulb />
          {hint ? hintLabel : "Hint"}
        </button>
      )}
      <button onClick={() => reset(base, side, task)}>Restart</button>
    </>
  );
}
export function startLesson(i, reset) {
  const [name, note, path, pre, f] = courses[i],
    g = new Chess(f);
  if (pre) pre.split(" ").forEach((m) => g.move(m));
  reset(g.fen(), g.turn(), {
    name,
    note,
    i,
    line: path.split(" ").map((m) => g.move(m).lan),
  });
}
