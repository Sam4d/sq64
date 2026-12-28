import { PieceSet, pieceUrl } from "./pieces";
import Lines from "./Repertoire";
import { TrainingLinks } from "./Training";
import { Charts } from "./Extra";
import React, { useState, useMemo } from "react";
import Saher from "./Saher";
import { Chess } from "chess.js";
import {
  Cat,
  Fish,
  ScanEye,
  Check,
  Lightbulb,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
} from "lucide-react";
import { courses, contrasts, tracks, order } from "./courses";
import { pieceName } from "./Board";
import { weakness } from "./report";

import { Select } from "./Settings";
const extraPieces = {
  82: "B",
  83: "P",
  84: "P",
  85: "P",
  92: "Q",
  93: "R",
  94: "P",
  95: "R",
};
export function CourseIcon({ id }) {
  const setName = React.useContext(PieceSet);
  const portrait = 200 + ((id * 17 + 3) % 53) * 50;
  const move = courses[id]?.[2];
  const piece = move
    ? move.startsWith("O")
      ? "K"
      : (move.match(/^[KQRBN]/)?.[0] ?? "P")
    : (extraPieces[id] ?? "N");
  return (
    <i aria-hidden="true" className="lessonIcon">
      <img
        loading="lazy"
        decoding="async"
        src={"/cats/" + portrait + ".webp"}
        alt=""
      />
      <img
        className={id < 53 ? "ivory" : "ink"}
        alt=""
        src={pieceUrl(setName, id < 53 ? "w" : "b", piece)}
      />
    </i>
  );
}
const drills = [
  ["Queen vs king", "8/6k1/8/8/8/8/3K4/4Q3 w - - 0 1"],
  ["Rook vs king", "8/5k2/8/8/8/8/2K5/7R w - - 0 1"],
  ["King and pawn", "4k3/8/4K3/8/4P3/8/8/8 w - - 0 1"],
  [
    "Lucena · Build a bridge",
    "2K5/2P1k3/8/8/8/8/3R4/r7 w - - 0 1",
    false,
    "Cut off the king. Bring your rook to the fourth rank to shelter your king from checks.",
  ],
  [
    "Philidor · Hold the draw",
    "4k3/8/r7/4K3/4P3/8/8/7R b - - 0 1",
    true,
    "Keep your rook on the sixth rank until the pawn advances. Then check from behind.",
  ],
  [
    "Rook pawn · Hold the draw",
    "7k/8/6K1/7P/8/8/8/8 b - - 0 1",
    true,
    "Stay close to the promotion corner. Face the other king and watch for stalemate.",
  ],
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
      (expected.captured
        ? "Try taking their " +
          pieceName[expected.captured] +
          " with your " +
          pieceName[expected.piece] +
          "."
        : "Try the " +
          pieceName[expected.piece] +
          " on " +
          expected.from +
          ". " +
          task.note))
  );
}
export function Catalog({
  launch,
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
  libraryState,
}) {
  const saved = libraryState.current;
  const [section, pick] = useState(saved.section ?? "All"),
    [level, setLevel] = useState(saved.level ?? "All"),
    [status, setStatus] = useState(saved.status ?? "All"),
    [query, search] = useState(saved.query ?? ""),
    [error, warn] = useState("");
  const report = useMemo(() => weakness(games), [games]);
  const shelf = React.useRef(null);
  React.useLayoutEffect(() => {
    shelf.current.scrollTop = saved.scroll || 0;
  }, []);
  const show = (t) => section === "All" || section === t;
  const extras = level === "All" && status === "All";
  const match = (name) =>
    name.toLowerCase().includes(query.trim().toLowerCase());
  const groups = tracks
    .filter(([name, l]) => show(name) && (level === "All" || l === level))
    .map(([name, l, ids]) => [
      name,
      l,
      ids.filter(
        (i) =>
          match(courses[i][0] + " " + name + " " + courses[i][1]) &&
          (status === "All" ||
            done.includes(courses[i][0]) === (status === "Completed")),
      ),
    ])
    .filter((t) => t[2].length);
  const sequence = groups.flatMap((t) => t[2]);
  const open = (i, seq = sequence) => {
    rememberList();
    lesson(i, seq);
  };
  function choose(section) {
    pick(section);
    search("");
    setLevel("All");
    setStatus("All");
  }
  const formats = [...defaults, ...repertoire].filter((e) =>
    match(e.split("|")[1] || ""),
  );
  const gamesList = drills.filter(([n]) => match(n));
  const showLines =
    extras && show("Repertoire") && (!query || formats.length > 0);
  const showDrills = extras && show("Drills") && gamesList.length > 0;
  function rememberList() {
    libraryState.current = {
      section,
      level,
      status,
      query,
      scroll: shelf.current.scrollTop,
    };
  }
  function run(entry) {
    rememberList();
    try {
      const t = parse(entry);
      reset(t.base, t.side, {
        ...t,
        icon: 82 + [...defaults, ...repertoire].indexOf(entry),
        rep: true,
        note: "Play your prepared moves from memory. I’ll handle the other side.",
      });
    } catch {
      warn("This line needs legal moves from the starting position.");
    }
  }
  return (
    <main ref={shelf} className="library" inert={inert}>
      <div className="shelf">
        <div className="row">
          <h1>Courses</h1>
          <b>
            {courses.filter(([n]) => done.includes(n)).length} /{" "}
            {courses.length} lessons
          </b>
        </div>
        <button className="daily" onClick={daily}>
          <Saher mood="Good" speech="daily" />
          <span>
            <b>{today.length >= 3 ? "Daily goal met" : "Today’s practice"}</b>
            <small>
              {Math.min(3, today.length)} / 3 puzzles · {due.length} reviews due
            </small>
          </span>
          <ArrowRight />
        </button>
        <TrainingLinks {...{ launch, lesson, done }} />
        <div className="quickLinks">
          <button
            aria-pressed={section === "Repertoire"}
            onClick={() => {
              choose("Repertoire");
            }}
          >
            <Fish />
            Repertoire
          </button>
          <button
            aria-pressed={section === "Drills"}
            onClick={() => {
              choose("Drills");
            }}
          >
            <Cat />
            Drills
          </button>
          <button
            onClick={() =>
              document
                .querySelector(".report")
                .scrollIntoView({ block: "start" })
            }
          >
            <ScanEye />
            Report
          </button>
        </div>
        <div className="courseFilters">
          {[
            [
              section,
              (v) =>
                ["Repertoire", "Drills"].includes(v) ? choose(v) : pick(v),
              "Topic",
              ["All", ...tracks.map((t) => t[0]), "Repertoire", "Drills"],
              "All topics",
            ],
            [
              level,
              setLevel,
              "Level",
              ["All", "Beginner", "Intermediate", "Advanced"],
              "All levels",
            ],
            [
              status,
              setStatus,
              "Progress",
              ["All", "Unfinished", "Completed"],
              "Progress",
            ],
          ].map(([v, set, label, values, all]) => (
            <Select
              key={label}
              aria-label={label}
              value={v}
              onChange={(e) => set(e.target.value)}
            >
              {values.map((o) => (
                <option key={o} value={o}>
                  {o === "All" ? all : o}
                </option>
              ))}
            </Select>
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
        {!sequence.length && !showLines && !showDrills && (
          <div className="emptyShelf">
            No lessons match.{" "}
            <button onClick={() => choose("All")}>Clear filters</button>
          </div>
        )}
        {groups.map(([name, l, ids]) => (
          <div key={name}>
            <div className="row">
              <h2>{name}</h2>
              <small>
                {l} · {ids.filter((i) => done.includes(courses[i][0])).length}/
                {ids.length}
              </small>
            </div>
            <div className="tilegrid">
              {ids.map((i) => {
                const [title, , path] = courses[i],
                  finished = done.includes(title),
                  moves = Math.ceil(path.split(" ").length / 2);
                return (
                  <button key={i} aria-label={title} onClick={() => open(i)}>
                    <CourseIcon id={i} />
                    <span>
                      {title}
                      <small>
                        {finished
                          ? "Completed"
                          : moves + (moves === 1 ? " move" : " moves")}
                      </small>
                    </span>
                    {finished ? <Check /> : <ChevronRight />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {showLines && (
          <div>
            <h2>Opening repertoire</h2>
            <div className="tilegrid">
              {formats.map((entry) => (
                <button key={entry} onClick={() => run(entry)}>
                  <CourseIcon
                    id={82 + [...defaults, ...repertoire].indexOf(entry)}
                  />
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
            <Lines {...{ defaults, repertoire, saveLines, games }} />
            {error && <p>{error}</p>}
          </div>
        )}
        {showDrills && (
          <div>
            <h2>Play out an endgame</h2>
            <div className="tilegrid">
              {gamesList.map(([name, f, hold, tip]) => (
                <button
                  key={name}
                  onClick={() => {
                    rememberList();
                    reset(f, f.split(" ")[1], {
                      hold,
                      name,
                      line: [],
                      icon: 92 + drills.findIndex((d) => d[0] === name),
                      drill: true,
                      note:
                        tip ||
                        "Finish with checkmate against Stockfish. Careful, stalemate is a draw.",
                    });
                  }}
                >
                  <CourseIcon
                    id={92 + drills.findIndex((d) => d[0] === name)}
                  />
                  <span>
                    {name}
                    <small>
                      {hold ? "Hold a draw" : "Win"} against Stockfish
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="report">
          <Charts report={report} />
          <h2>Weakness report</h2>
          <p>From {report.count} graded moves in saved games</p>
          {report.rows.map(([label, n, tip], i) => (
            <div key={label}>
              <b>
                {n} · {label}
              </b>
              <small>{tip}</small>
              <button
                onClick={() => {
                  const list = report.events[i]
                    .filter((e) => e.move)
                    .map((e) => ({
                      ...e,
                      answer: e.move,
                      note:
                        "This was the stronger option in your game against " +
                        e.name +
                        ".",
                    }));
                  if (list.length)
                    launch({ mode: 7, custom: list, name: label });
                  else if (i === 2) launch({ mode: 5 });
                  else open(i === 0 ? 48 : 10, [i === 0 ? 48 : 10]);
                }}
              >
                Practice {label.toLowerCase()}
              </button>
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
      <div className="lessonHeading">
        <CourseIcon id={task.i ?? task.icon ?? 82} />
        <h2>{task.name}</h2>
      </div>
      {task.drill && outcome ? (
        <b>
          {solved ? "Goal reached · " : "Try again · "}
          {outcome}
        </b>
      ) : solved ? (
        <button
          className="primary"
          onClick={() =>
            task.next?.length ? lesson(task.next[0], task.next) : reset()
          }
        >
          {task.next?.length ? "Continue" : "Finish"} <ArrowRight />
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
export function startLesson(i, reset, sequence = order) {
  const [name, note, path, pre, f] = courses[i],
    g = new Chess(f);
  if (pre) pre.split(" ").forEach((m) => g.move(m));
  reset(g.fen(), g.turn(), {
    name,
    note,
    i,
    next: sequence.slice(sequence.indexOf(i) + 1),
    line: path.split(" ").map((m) => g.move(m).lan),
  });
}
