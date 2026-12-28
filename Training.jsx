import { getPack } from "./puzzleBank.js";
import { soundMove } from "./sound";
import React, { useState, useEffect, useMemo } from "react";
import { Chess } from "chess.js";
import Board, { usePlan } from "./Board";
import { courses, order, tracks } from "./courses";
import Saher from "./Saher";
import { read, write } from "./rules";
import {
  Cat,
  Clock,
  Eye,
  Target,
  Grid3X3,
  Trophy,
  Brain,
  Route,
} from "lucide-react";
const modes = [
  ["Placement test", Route],
  ["What’s the threat?", Eye],
  ["Coordinates", Grid3X3],
  ["Visualisation", Brain],
  ["Blindfold", Cat],
  ["Puzzle rush", Clock],
  ["Guess the master’s move", Trophy],
];
function lessonPosition(i) {
  const [, note, path, pre, fen] = courses[i],
    g = new Chess(fen);
  if (pre) pre.split(" ").forEach((m) => g.move(m));
  const base = g.fen(),
    answer = g.move(path.split(" ")[0]);
  return { base, answer: answer.lan, note };
}
const placements = [26, 32, 9, 10, 49, 67, 14, 80].map(lessonPosition);
const master = () => {
  const [, , line, pre] = courses[14],
    g = new Chess();
  return (pre + " " + line)
    .split(" ")
    .map((s) => g.move(s))
    .filter((m, i) => i >= 10 && m.color === "w")
    .map((m) => ({
      base: m.before,
      answer: m.lan,
      note: "Paul Morphy played " + m.san + ".",
    }));
};
const threats = [
  [
    "e4 e5 Bc4 Nc6 Qh5",
    "Qxf7#",
    "The bishop guards f7. The queen threatens mate.",
  ],
  ["e4 e5 Nf3", "Nxe5", "The knight can take the unguarded e5 pawn."],
  ["e4 d5 exd5 Qxd5 Nc3", "Nxd5", "The new knight attacks the queen."],
  ["f3 e5 g4 Nc6", "Qh4#", "The diagonal to the king is wide open."],
  [
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5",
    "Nxf7",
    "The knight can fork the rook and queen.",
  ],
].map(([path, san, note]) => {
  const g = new Chess();
  path.split(" ").forEach((m) => g.move(m));
  const fen = g.fen().split(" ");
  fen[1] = g.turn() === "w" ? "b" : "w";
  fen[3] = "-";
  const base = fen.join(" ");
  return {
    base,
    answer: new Chess(base).move(san).lan,
    note,
    last: g.history().at(-1),
  };
});
export function TrainingLinks({ launch, done, lesson }) {
  const placement = read("placement", 0),
    path = order.slice(placement),
    next = path.find((i) => !done.includes(courses[i][0]));
  return (
    <details className="academy">
      <summary>Training room · 7 modes</summary>
      <div className="modeList">
        {modes.map(([name, I], i) => (
          <button key={name} onClick={() => launch({ mode: i })}>
            <I />
            {name}
          </button>
        ))}
      </div>
      <button
        className="primary"
        onClick={() => lesson(next ?? 0, order.slice(order.indexOf(next ?? 0)))}
      >
        Guided path · {courses[next ?? 0][0]}
      </button>
    </details>
  );
}
function square() {
  return (
    "abcdefgh"[Math.floor(Math.random() * 8)] +
    (1 + Math.floor(Math.random() * 8))
  );
}
function Spaces({ memory }) {
  const [goal, set] = useState(square),
    [score, hit] = useState(0),
    [msg, say] = useState(""),
    [path, change] = useState(""),
    [flip, reverse] = useState(false);
  function next() {
    const start = square(),
      file = start.charCodeAt(0) - 97,
      rank = +start[1];
    const dx = file < 4 ? 2 : -2,
      dy = rank < 5 ? 1 : -1;
    change(
      "From " +
        start +
        ", go two files " +
        (dx > 0 ? "toward h" : "toward a") +
        " and one rank " +
        (dy > 0 ? "up" : "down") +
        ".",
    );
    set(memory ? String.fromCharCode(97 + file + dx) + (rank + dy) : start);
  }
  useEffect(next, []);
  return (
    <>
      <p>
        {memory ? path : "Tap " + goal} · {score} correct
      </p>
      <div className="spaceBoard">
        {Array.from({ length: 64 }, (_, i) => {
          const j = flip ? 63 - i : i,
            s = "abcdefgh"[j % 8] + (8 - (j >> 3));
          return (
            <button
              key={j}
              aria-label={s}
              className={((j % 8) + (j >> 3)) % 2 ? "deep" : ""}
              onClick={() => {
                if (s === goal) {
                  hit(score + 1);
                  say("Correct · " + s);
                  next();
                } else say("That was " + s + ". Try again.");
              }}
            />
          );
        })}
      </div>
      <p>{msg}</p>
      <button onClick={() => reverse(!flip)}>Flip board</button>
    </>
  );
}
function Trial({ session, lesson, close }) {
  const { mode, custom } = session,
    [pool, load] = useState([]),
    [i, pick] = useState(0),
    [score, hit] = useState(0),
    [note, say] = useState(""),
    [reveal, peek] = useState(false),
    [played, record] = useState([]),
    [until, start] = useState(0),
    [left, seconds] = useState(180);
  const rush = mode === 5,
    blind = mode === 4;
  const tasks = useMemo(
    () => custom || [placements, threats, [], [], [{}], pool, master()][mode],
    [mode, pool, custom],
  );
  const t = tasks[i],
    g = useMemo(() => {
      const b = new Chess(t?.base);
      played.forEach((m) => b.move(m));
      return b;
    }, [t, played]);
  const plan = usePlan(g);
  useEffect(() => {
    if (!rush) return;
    getPack(0)
      .then((rows) => {
        const list = rows.filter((a) => a[3].includes("mateIn1"));
        for (let k = list.length - 1; k > 0; k--) {
          const j = Math.floor(Math.random() * (k + 1));
          [list[k], list[j]] = [list[j], list[k]];
        }
        // A rush only needs the current position. Avoid replaying the entire pack up front.
        load(
          list.map((a) => {
            const [first, answer] = a[1].split(" ");
            return {
              get base() {
                const b = new Chess(a[0]);
                b.move(first);
                return b.fen();
              },
              answer,
              note: "Mate in one.",
            };
          }),
        );
        start(Date.now() + 180000);
      })
      .catch(() => say("Puzzles unavailable offline."));
  }, [rush]);
  useEffect(() => {
    if (!until) return;
    const timer = setInterval(
      () => seconds(Math.max(0, Math.ceil((until - Date.now()) / 1000))),
      250,
    );
    return () => clearInterval(timer);
  }, [until]);
  if (rush && !until) return <p>{note || "Loading puzzles…"}</p>;
  if (!t || left === 0) {
    const skip =
      score >= 7
        ? order.indexOf(14)
        : score >= 5
          ? order.indexOf(17)
          : score >= 3
            ? order.indexOf(5)
            : 0;
    return (
      <>
        <h2>
          {score} correct · {i} tried
        </h2>
        {mode === 0 && (
          <button
            className="primary"
            onClick={() => {
              write("placement", skip);
              close();
              lesson(order[skip], order.slice(skip));
            }}
          >
            Start path · {courses[order[skip]][0]}
          </button>
        )}
        <button onClick={close}>Back to courses</button>
      </>
    );
  }
  function submit(move) {
    if (blind) {
      soundMove(new Chess(g.fen()).move(move));
      record([...played, move]);
      peek(false);
      return;
    }
    if (until && Date.now() >= until) return;
    const m = new Chess(g.fen()).move(move),
      correct = m.lan === t.answer || (rush && m.san.endsWith("#"));
    soundMove(m);
    if (correct) hit(score + 1);
    if (rush) {
      say(correct ? "Mate!" : "Miss · " + new Chess(t.base).move(t.answer).san);
      pick(i + 1);
      return;
    }
    say(
      (correct
        ? "Correct! "
        : "Try " + new Chess(t.base).move(t.answer).san + ". ") + t.note,
    );
  }
  return (
    <>
      <p>
        {blind
          ? "Play both sides from memory"
          : rush
            ? left + "s · Find mate in one"
            : mode === 1
              ? "After " + t.last + ", play the threat if the opponent passes"
              : mode === 6
                ? "Morphy · Opera Game, 1858"
                : custom
                  ? t.name
                  : "Play the best move"}{" "}
        · {g.turn() === "w" ? "White" : "Black"} to move
      </p>
      <div className={"practiceBoard " + (blind && !reveal ? "veil" : "")}>
        <Board
          key={i}
          game={g}
          enabled={!g.isGameOver() && (!note || rush || blind)}
          flip={!blind && g.turn() === "b"}
          coords
          plan={plan}
          hint={note && !rush ? t.answer : null}
          move={submit}
        />
      </div>
      <p>
        {blind
          ? g.history().join(" ") || "Start with White."
          : note || "Move " + (i + 1) + " of " + tasks.length}
      </p>
      {blind ? (
        <>
          <button onClick={() => peek(!reveal)}>
            {reveal ? "Hide" : "Reveal"} pieces
          </button>
          <button onClick={() => record([])}>Reset</button>
        </>
      ) : (
        !rush && (
          <button
            className="primary"
            onClick={() => {
              say("");
              pick(i + 1);
            }}
          >
            {note ? "Next" : "Skip"}
          </button>
        )
      )}
      <small>{score} correct</small>
    </>
  );
}
export function Training({ session, lesson, close }) {
  const m = session.mode;
  return (
    <main className="library">
      <div className="lab">
        <button onClick={close}>‹ Courses</button>
        <div className="row">
          <h2>{session.name || modes[m][0]}</h2>
          <Saher />
        </div>
        {m === 2 || m === 3 ? (
          <Spaces memory={m === 3} />
        ) : (
          <Trial {...{ session, lesson, close }} />
        )}
      </div>
    </main>
  );
}
