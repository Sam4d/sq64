import React, {
  useState as state,
  useEffect as effect,
  useMemo,
  useRef,
} from "react";
import { createRoot } from "react-dom/client";
import { Chess } from "chess.js";
import {
  Menu,
  Trophy,
  Frown,
  Handshake,
  ChartNoAxesCombined,
  Eye,
  EyeOff,
  Moon,
  Sun,
  History,
  Puzzle,
  GraduationCap,
  BookOpen,
  Settings2,
  Settings,
  Volume2,
  VolumeX,
  FlipVertical2,
  ChevronDown,
  Play,
  BrainCircuit,
  Cpu,
  Clock3,
  Infinity as Unlimited,
  Shuffle,
  ArrowRight,
  Lightbulb,
  Undo2,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  UserRound,
  Smile,
  ChessKnight,
  Flag,
  Copy,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import { Evaluation } from "./Evaluation";
import { comment, verdict, finalWords } from "./dialogue";
import { unlock, soundMove, soundResult } from "./sound";
import Board, { pieceName, PlanTools, usePlan } from "./Board";
import { Opponent, catName, names } from "./Opponent";
import Saher from "./Saher";
import Review, { Badge, Trends } from "./Review";
import { timeline, useGrades } from "./analysis";
import { archive } from "./archive";
import { puzzleUpdate } from "./strength";
import { playStock, fish, human, warmMaia, warmOpponent } from "./engine";
import { courses } from "./courses";

function saved(name, value) {
  let [v, set] = state(
    () => JSON.parse(localStorage.getItem(name) ?? "null") ?? value,
  );
  effect(() => {
    localStorage.setItem(name, JSON.stringify(v));
  }, [v]);
  return [v, set];
}
const sides = { w: "White", b: "Black" },
  opposite = (c) => (c === "w" ? "b" : "w");
const nav = {
  Play: ChessKnight,
  Puzzles: Puzzle,
  Coach: GraduationCap,
  Courses: BookOpen,
};
const initial = new Chess().fen();
function position(fen, moves = []) {
  let g = new Chess(fen);
  moves.forEach((x) => g.move(x));
  return g;
}
function line(fen, moves) {
  let g = new Chess(fen);
  return moves.map((x) => g.move(x).san).join(" ");
}
function explanation(g, m) {
  let c = new Chess(g.fen()),
    a = c.move(m);
  let why = a.san.endsWith("#")
    ? "That’s checkmate."
    : a.isKingsideCastle() || a.isQueensideCastle()
      ? "Castle to shelter your king and activate the rook."
      : c.inCheck()
        ? "This gives check and forces a response."
        : a.captured
          ? "You capture a " + pieceName[a.captured] + "."
          : a.promotion
            ? "Promote to a " + pieceName[a.promotion] + "."
            : null;
  let threats = c
    .board()
    .flat()
    .filter(
      (p) =>
        p &&
        p.color === c.turn() &&
        c.attackers(p.square, a.color).includes(a.to),
    )
    .sort((a, b) => "pnbrqk".indexOf(b.type) - "pnbrqk".indexOf(a.type));
  if (!why && threats.length)
    why =
      "This attacks the " +
      pieceName[threats[0].type] +
      " on " +
      threats[0].square +
      ".";
  if (!why && "nb".includes(a.piece) && "18".includes(a.from[1]))
    why = "Develop your " + pieceName[a.piece] + " off the back rank.";
  return (
    a.san +
    " · Move your " +
    pieceName[a.piece] +
    " from " +
    a.from +
    " to " +
    a.to +
    ". " +
    (why || "Look for your opponent’s best reply.")
  );
}
function Icon({ title, children, onClick }) {
  return (
    <button className="icon" title={title} aria-label={title} onClick={onClick}>
      {children}
    </button>
  );
}
function Select({ children, ...props }) {
  return (
    <div className="select">
      <select {...props}>{children}</select>
      <ChevronDown size={16} />
    </div>
  );
}
function Rating({ value, onChange, label = "Opponent rating" }) {
  return (
    <div>
      <label>
        {label}
        <strong>
          {value} <small>Elo</small>
        </strong>
      </label>
      <input
        aria-label={label}
        type="range"
        min="200"
        max="2800"
        step="50"
        value={value}
        style={{ "--percent": (value - 200) / 26 + "%" }}
        onChange={(e) => onChange(+e.target.value)}
      />
      <div className="limits">
        <span>200</span>
        <span>2800</span>
      </div>
    </div>
  );
}
function App() {
  const [tab, setTab] = state("Play"),
    [modal, show] = state(""),
    [elo, setElo] = saved("elo", 1200),
    [rating, rate] = saved("rating", 1000),
    [engine, setEngine] = saved("engine", "Maia"),
    [color, setColor] = state("w"),
    [side, setSide] = state("w"),
    [flip, setFlip] = state(false),
    [time, setTime] = state(0),
    [clocks, clock] = state({}),
    [active, start] = state(false),
    [end, finish] = state(""),
    [sound, mute] = saved("sound", true),
    [coords, setCoords] = saved("coords", true),
    [depth, setDepth] = saved("depth", 14),
    [lines, setLines] = saved("lines", 2),
    [palette, setPalette] = saved("boardPalette", "Olive");
  const [base, setBase] = state(initial),
    [moves, record] = state([]),
    [cursor, seek] = state(0),
    [hint, arrow] = state(""),
    [suggestion, suggest] = state(""),
    [setName, choosePieces] = saved("pieceSet", "flat"),
    [msg, say] = state(""),
    [analysis, result] = state([]),
    [fallback, warn] = state(false),
    [thinking, busy] = state(false);
  const [missed, review] = saved("missed", []);
  const [book, library] = state({}),
    [pool, puzzles] = state([]),
    [theme, filter] = state("All themes"),
    [task, assign] = state(null),
    [done, complete] = saved("done", []),
    [seen, remember] = saved("seen", []),
    [failed, fail] = state(false),
    [search, query] = state(""),
    [fen, input] = state("");
  const [night, dark] = saved("night", true);
  const [menu, expand] = state(false),
    [meter, toggleMeter] = saved("meter", true);
  const [pendingTab, queueTab] = state("");
  const [study, studyMode] = state(false),
    [report, openReport] = state(null),
    [games, listGames] = state([]),
    [storageError, storageFail] = state(false);
  const id = useRef(Date.now());
  const coached = tab === "Coach" && !study;
  const play = tab === "Play" || coached,
    coach = tab === "Coach" && study,
    puzzle = tab === "Puzzles",
    training = puzzle || tab === "Courses";

  const previous = useRef([]);
  const all = useMemo(
    () => timeline(base, moves, previous.current),
    [base, moves],
  );
  effect(() => {
    previous.current = all;
  }, [all]);
  const visible = useMemo(() => all.slice(0, cursor), [all, cursor]);
  const game = useMemo(
    () => new Chess(visible.at(-1)?.after || base),
    [base, visible],
  );
  const plan = usePlan(game);
  const repetition = useMemo(() => {
    const key = (f) => f.split(" ").slice(0, 4).join(" ");
    const target = key(game.fen());
    return (
      [base, ...visible.map((m) => m.after)].filter((f) => key(f) === target)
        .length >= 3
    );
  }, [visible, game, base]);
  const history = useMemo(() => visible.map((m) => m.san), [visible]);
  const grades = useGrades(all, book, active);
  const lastMine = all.findLastIndex((m, i) => m.color === side && i < cursor);
  const feedback = grades[lastMine];
  const turn = game.turn(),
    past = cursor < moves.length,
    over = useMemo(() => game.isGameOver() || repetition, [game, repetition]),
    setup = play && !active;
  const solved = task && cursor === task.line.length,
    auto = task && !solved && cursor % 2 === 1;
  const outcome =
    end ||
    (over
      ? game.isCheckmate()
        ? sides[opposite(turn)] + " wins by checkmate"
        : "Draw"
      : "");
  const enabled =
    !outcome &&
    !past &&
    (coach || (play && side === turn) || (task && !solved && !auto));
  effect(() => {
    if (active && !past && over && !end) finish(outcome);
  }, [active, past, over, end, outcome]);
  const resultName = verdict(end, side);
  const resultReason =
    end !== "Draw"
      ? end
      : repetition
        ? "Threefold repetition"
        : game.isStalemate()
          ? "Stalemate"
          : game.isInsufficientMaterial()
            ? "Insufficient material"
            : "Fifty-move rule";
  const announced = useRef(null);
  effect(() => {
    if (!active || !resultName || announced.current === id.current) return;
    announced.current = id.current;
    if (sound) soundResult(resultName);
    show(resultName);
  }, [active, resultName, sound]);
  effect(() => {
    function escape(e) {
      if (e.key === "Escape") {
        show("");
        expand(false);
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  function current() {
    const rows = [];
    for (const [i, r] of grades.entries()) {
      if (!r.label || moves[i] !== r.lan) break;
      rows.push(r);
    }
    return {
      id: id.current,
      base,
      moves,
      side,
      engine,
      opponent: catName(elo),
      elo,
      tab,
      outcome: past ? end : outcome,
      rows: active ? rows : [],
      stored: active,
    };
  }
  effect(() => {
    if (active && !past) archive(current()).catch(() => storageFail(true));
  }, [active, moves, outcome, grades]);
  async function historyList() {
    if (active && time && !outcome) {
      show("Clock running");
      return;
    }
    try {
      listGames((await archive()).reverse());
      show("Saved games");
    } catch {
      storageFail(true);
    }
  }
  effect(() => {
    if (engine === "Maia" && play && !navigator.connection?.saveData)
      warmMaia();
    if (engine === "Stockfish" && play) warmOpponent();
  }, [engine, play]);
  effect(() => {
    document.documentElement.dataset.mode = night ? "dark" : "light";
  }, [night]);
  const log = useRef();
  const opening = useMemo(
    () =>
      history
        .map((_, i) => book[history.slice(0, i + 1).join(" ")])
        .filter(Boolean)
        .at(-1),
    [history, book],
  );
  effect(() => {
    document.querySelector("main:not(.review) aside")?.scrollTo(0, 0);
  }, [tab, task, active]);
  effect(() => {
    fetch("/book.json")
      .then((r) => r.json())
      .then(library);
  }, []);
  effect(() => {
    if (puzzle && !pool.length)
      fetch("/puzzles.json")
        .then((r) => r.json())
        .then(puzzles)
        .catch(() => say("Could not load puzzles. Please reload."));
  }, [puzzle]);
  effect(() => {
    if (puzzle && pool.length && !task) nextPuzzle();
  }, [pool, puzzle, task]);
  effect(() => {
    const box = log.current,
      btn = box?.children[cursor - 1];
    if (!btn) return;
    box.scrollTop = btn.offsetTop - box.offsetTop - box.clientHeight / 2;
    box.scrollLeft = btn.offsetLeft - box.offsetLeft - box.clientWidth / 2;
  }, [moves, cursor, grades]);
  function clear() {
    arrow("");
    suggest("");
    say("");
    result([]);
    busy(false);
  }
  function reset(f = initial, c = "w", t = null) {
    clear();
    show("");
    setColor(c);
    setBase(f);
    record([]);
    seek(0);
    setSide(c);
    setFlip(c === "b");
    start(false);
    finish("");
    assign(t);
    fail(false);
    warn(false);
    clock({});
    query("");
  }
  function navigate(name, confirmed = false) {
    expand(false);
    if (name === tab) {
      openReport(null);
      return;
    }
    if (active && !outcome && play && !confirmed) {
      queueTab(name);
      show("Leave game?");
      return;
    }
    openReport(null);
    reset();
    studyMode(false);
    setTab(name);
    show("");
  }
  function begin(event) {
    const c =
      color === "random" ? (event && Math.random() < 0.5 ? "b" : "w") : color;
    id.current = Date.now();
    reset(initial, c);
    clock({ w: time * 60, b: time * 60 });
    start(true);
  }
  function commit(m) {
    clear();
    let a = new Chess(game.fen()).move(m);
    if (sound) soundMove(a, a.color === side);
    record([...moves.slice(0, cursor), a.lan]);
    seek(cursor + 1);
  }
  function move(m) {
    if (!enabled) return;
    if (setup) begin();
    if (task) {
      let a = new Chess(game.fen()).move(m);
      if (
        a.lan !== task.line[cursor] &&
        !(puzzle && a.san.endsWith("#") && cursor === task.line.length - 1)
      ) {
        if (puzzle && !failed) {
          rate(puzzleUpdate(rating, task.level, false));
          review([...new Set([...missed, task.id])]);
        }
        fail(true);
        say(
          a.san +
            "? I admire the confidence. Try a different move or ask for a hint.",
        );
        return;
      }
      if (cursor + 1 === task.line.length) {
        if (puzzle) {
          remember([...seen, task.id]);
          if (!failed) {
            rate(puzzleUpdate(rating, task.level, true));
            review(missed.filter((id) => id !== task.id));
          }
        } else complete([...new Set([...done, task.name])]);
      }
    }
    commit(m);
  }
  effect(() => {
    if (!active || !time || end || over) return;
    let stamp = Date.now(),
      left = clocks[turn];
    const timer = setInterval(() => {
      let rest = left - (Date.now() - stamp) / 1000;
      clock((prev) => ({ ...prev, [turn]: Math.max(0, rest) }));
      if (rest <= 0) finish(sides[opposite(turn)] + " wins on time");
    }, 200);
    return () => clearInterval(timer);
  }, [active, time, turn, end, over]);
  effect(() => {
    if (auto) {
      const id = setTimeout(() => commit(task.line[cursor]), 460);
      return () => clearTimeout(id);
    }
    if (!active || outcome || past || turn === side) return;
    let cancelled = false,
      stop,
      timer;
    const due = Date.now() + 210 + Math.random() * 100;
    const deliver = (m) => {
      if (!cancelled)
        timer = setTimeout(
          () => {
            if (m) commit(m);
            else finish("Engine unavailable");
          },
          Math.max(0, due - Date.now()),
        );
    };
    function stock() {
      stop = playStock(game, depth, elo, deliver);
    }
    if (engine === "Maia")
      human(game, elo, elo).then((m) => {
        if (cancelled) return;
        if (m) {
          warn(false);
          deliver(m);
        } else {
          warn(true);
          stock();
        }
      });
    else stock();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      stop?.();
    };
  }, [game, active, outcome, auto]);
  effect(() => {
    if (!thinking) return;
    return fish(game, depth, 20, lines, (move, data) => {
      busy(false);
      if (!move) return say("Stockfish unavailable.");
      if (coach) {
        arrow(move);
        say(explanation(game, move));
      } else pieceHint(move);
      result(data);
    });
  }, [thinking, game]);
  function pieceHint(move) {
    const square = move.slice(0, 2);
    suggest(move);
    arrow(square);
    say(
      "Try the " +
        pieceName[game.get(square).type] +
        " on " +
        square +
        ". Where would you put it?",
    );
  }
  const hintLabel =
    hint.length === 2
      ? "Show move"
      : hint
        ? "Hide hint"
        : thinking
          ? "Thinking…"
          : "Get a hint";
  function hintMe() {
    if (hint.length === 2) {
      arrow(suggestion);
      say(explanation(game, suggestion));
      return;
    }
    if (hint) {
      clear();
      return;
    }
    if (task) {
      pieceHint(task.line[cursor]);
      if (puzzle) {
        fail(true);
        review([...new Set([...missed, task.id])]);
      }
    } else busy(true);
  }
  function nextPuzzle(t = theme, r = rating) {
    const candidates = pool.filter(
      (a) => t === "All themes" || a[3].split(" ").includes(t),
    );
    if (!candidates.length) return;
    const solvedIds = new Set(seen);
    const fresh = candidates.filter(
      (a) => !solvedIds.has(a[4]) && a[4] !== task?.id,
    );
    const [f, m, level, tags, id] = (fresh.length ? fresh : candidates)
      .map((a) => [Math.abs(a[2] - r) + Math.random() * 180, a])
      .sort((a, b) => a[0] - b[0])[0][1];
    loadPuzzle([f, m, level, tags, id]);
  }
  function loadPuzzle([f, m, level, tags, id]) {
    let [first, ...line] = m.split(" "),
      g = position(f, [first]);
    reset(g.fen(), g.turn(), { line, id, level, tags, first: g.history()[0] });
  }
  function lesson(i) {
    const [name, note, path, pre, f] = courses[i],
      g = position(f, pre?.split(" ").filter(Boolean));
    reset(g.fen(), g.turn(), {
      name,
      note,
      i,
      line: path.split(" ").map((m) => g.move(m).lan),
    });
  }
  function player(c) {
    const me = c === side,
      seconds = Math.ceil(clocks[c] ?? time * 60);
    return (
      <div className="player">
        <div className={"avatar " + (me ? "me" : "")}>
          {me ? <Smile /> : play ? <Opponent elo={elo} /> : <ChessKnight />}
        </div>
        <b className="playerName">
          {play ? (me ? "You" : catName(elo)) : sides[c]}
        </b>
        {play && !me && <span className="badge">{elo}</span>}
        {play && !me && (
          <small className="engineNote">
            {fallback
              ? "Stockfish fallback"
              : engine === "Maia"
                ? "Maia 3"
                : "Stockfish 19"}
          </small>
        )}
        {active && !outcome && turn === c && <i className="dot" />}
        {c === (flip ? "b" : "w") && <PlanTools plan={plan} />}
        <div className={"clock " + (active && turn === c ? "running" : "")}>
          {time && play ? (
            Math.floor(seconds / 60) +
            ":" +
            String(seconds % 60).padStart(2, "0")
          ) : (
            <Unlimited />
          )}
        </div>
      </div>
    );
  }
  const advice = thinking
    ? "I’m checking the position with Stockfish…"
    : msg ||
      (active && resultName ? finalWords[resultName] : null) ||
      (coached && active && lastMine >= 0
        ? feedback?.label
          ? all[lastMine].san +
            " · " +
            feedback.label +
            ". " +
            comment(feedback, all[lastMine], lastMine)
          : feedback?.error
            ? "I couldn’t evaluate that move."
            : "Checking " + all[lastMine].san + "…"
        : null) ||
      (solved
        ? "You found it. There goes my perfectly good lecture."
        : task?.note ||
          (puzzle
            ? "Look for checks, captures and threats."
            : coach
              ? "Play both sides, load a position, or ask me to find the strongest move."
              : setup
                ? coached
                  ? "I’ll grade every move. Yes, even the ones you call “creative.”"
                  : "Your move. Try to keep both rooks this time."
                : outcome
                  ? "Let’s review the turning points together."
                  : "Stuck? Tap the hint button. I won’t tell the pawns."));
  const historyPanel =
    setup || training ? null : (
      <>
        <div className="row">
          <h2>{outcome || sides[turn] + " to move"}</h2>
          <Icon title="Flip board" onClick={() => setFlip(!flip)}>
            <FlipVertical2 />
          </Icon>
        </div>
        <div className="muted">
          {opening?.join(" · ") || "Starting position"}
        </div>
        <div className="moves" ref={log}>
          {all
            .map((m) => m.san)
            .map((s, i) => (
              <button
                disabled={active && !!time && !outcome}
                key={i}
                className={cursor === i + 1 ? "picked" : ""}
                onClick={() => {
                  clear();
                  seek(i + 1);
                }}
              >
                {i % 2 === 0 && <small>{i / 2 + 1}.</small>}
                {s}
                {coached && <Badge label={grades[i]?.label} />}
              </button>
            ))}
        </div>
        <div className="row controls">
          {(!active || !time || outcome) && (
            <>
              <button
                aria-label="Previous move"
                disabled={!cursor}
                onClick={() => {
                  clear();
                  seek(cursor - 1);
                }}
              >
                <ChevronLeft />
              </button>
              <button
                aria-label="Next move"
                disabled={!past}
                onClick={() => {
                  clear();
                  seek(cursor + 1);
                }}
              >
                <ChevronRight />
              </button>
            </>
          )}
          {past ? (
            <button
              onClick={() => {
                clear();
                seek(moves.length);
              }}
            >
              Latest
            </button>
          ) : (
            !outcome && (
              <button
                aria-label="Undo"
                disabled={
                  !cursor ||
                  !!(play && (time || (side === "b" && cursor === 1)))
                }
                onClick={() => {
                  let i = Math.max(0, cursor - (play && turn === side ? 2 : 1));
                  clear();
                  record(moves.slice(0, i));
                  seek(i);
                }}
              >
                <Undo2 />
                Undo
              </button>
            )
          )}
          {play && !outcome && (
            <Icon
              title="Resign"
              onClick={() => {
                show("Resign game?");
              }}
            >
              <Flag />
            </Icon>
          )}
        </div>
        {!over && !end && (coach || (active && !past)) && (
          <button
            className="primary"
            disabled={thinking || (active && !enabled)}
            onClick={hintMe}
          >
            {hint.length === 2 ? <Eye /> : hint ? <EyeOff /> : <Lightbulb />}
            {coach && !hint ? "Analyze position" : hintLabel}
          </button>
        )}
        {hint.length > 2 &&
          analysis.map((a, i) => (
            <div className="variation" key={i}>
              <b>{a.score}</b> {line(game.fen(), a.moves.slice(0, 5))}
            </div>
          ))}
        {play && (
          <button
            className="secondary"
            onClick={() => {
              if (outcome) reset();
              else {
                queueTab("");
                show("Leave game?");
              }
            }}
          >
            <RotateCcw />
            New game
          </button>
        )}
        {moves.length > 0 && (!time || !active || outcome) && (
          <button
            className="secondary"
            onClick={() => {
              openReport(current());
              window.scrollTo(0, 0);
            }}
          >
            <ChartNoAxesCombined />
            Review game
          </button>
        )}
        {coach && (
          <>
            <button
              onClick={() => {
                reset();
                studyMode(false);
              }}
            >
              Play with Saher
            </button>
            <button
              className="secondary"
              onClick={() => {
                input(game.fen());
                show("Position");
              }}
            >
              Import PGN or FEN
            </button>
            <button onClick={() => reset()}>Reset board</button>
          </>
        )}
      </>
    );
  return (
    <div
      className={"app" + (menu ? " expanded" : "")}
      data-theme={palette}
      onPointerDown={() => {
        if (sound) unlock();
      }}
    >
      <div className="mobileBar" inert={!!modal || menu}>
        <Icon title="Navigation" onClick={() => expand(true)}>
          <Menu />
        </Icon>
        <button className="logo" onClick={() => navigate("Play")}>
          <img src="/mark.svg" />
          sq64
        </button>
        <Icon title="Settings" onClick={() => show("Settings")}>
          <Settings />
        </Icon>
      </div>
      <div className="phoneNav" inert={!!modal || menu}>
        {Object.entries(nav).map(([name, I]) => (
          <button
            key={name}
            aria-current={name === tab ? "page" : undefined}
            onClick={() => navigate(name)}
          >
            <I />
            {name}
          </button>
        ))}
        <button onClick={historyList}>
          <History />
          Games
        </button>
      </div>
      {menu && (
        <button
          className="shade"
          aria-label="Close navigation"
          onClick={() => expand(false)}
        />
      )}
      <header
        inert={!!modal}
        onClick={(e) => {
          if (e.target.closest("button")) expand(false);
        }}
      >
        <div className="bar">
          <button className="logo" onClick={() => navigate("Play")}>
            <img src="/mark.svg" alt="" />
            sq64
          </button>
          <nav>
            {Object.entries(nav).map(([name, I]) => (
              <button
                key={name}
                aria-label={name}
                title={name}
                aria-current={tab === name ? "page" : undefined}
                className={tab === name ? "current" : ""}
                onClick={() => navigate(name)}
              >
                <I />
                <span>{name}</span>
              </button>
            ))}
          </nav>
          <div className="tools">
            <Icon title="Saved games" onClick={historyList}>
              <History />
            </Icon>
            <Icon
              title={night ? "Light mode" : "Dark mode"}
              onClick={() => dark(!night)}
            >
              {night ? <Sun /> : <Moon />}
            </Icon>
            <Icon
              title={sound ? "Mute" : "Unmute"}
              onClick={() => {
                if (!sound) unlock();
                mute(!sound);
              }}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </Icon>
            <Icon title="Settings" onClick={() => show("Settings")}>
              <Settings />
            </Icon>
            <button
              className="profile"
              aria-label="Profile"
              onClick={() => show("Your progress")}
            >
              <UserRound />
            </button>
          </div>
        </div>
      </header>
      {storageError && (
        <p role="alert">Game storage unavailable in this browser.</p>
      )}
      {report ? (
        <Review
          key={report.id + "-" + report.moves.length}
          inert={!!modal || menu}
          setName={setName}
          data={report}
          book={book}
          coords={coords}
          close={() => openReport(null)}
        />
      ) : (
        <main
          inert={!!modal || menu}
          className={
            setup ? "setup" : active ? "playing" : coach ? "study" : "training"
          }
          key={tab + String(study)}
        >
          <section>
            {player(flip ? "w" : "b")}
            <div className={"frame " + (meter && !training ? "" : "plain")}>
              {meter && !training && (
                <Evaluation
                  game={game}
                  flip={flip}
                  live={coach}
                  draw={over && !game.isCheckmate()}
                  score={!cursor ? 0 : grades[cursor - 1]?.score}
                />
              )}
              <Board
                plan={plan}
                key={tab + base + String(flip)}
                moves={visible}
                {...{ game, flip, move, hint, enabled, coords, setName }}
              />
            </div>
            {player(flip ? "b" : "w")}
          </section>
          <aside key={tab + String(setup) + String(study)}>
            <div className="panel">
              {setup ? (
                <>
                  <div className="row">
                    <h1>{coached ? "Play with Saher" : "New game"}</h1>
                    <Icon
                      title="Game settings"
                      onClick={() => show("Settings")}
                    >
                      <Settings2 />
                    </Icon>
                  </div>
                  <div>
                    <label>Playing style</label>
                    <div className="seg">
                      {["Maia", "Stockfish"].map((n, i) => (
                        <button
                          key={n}
                          aria-pressed={engine === n}
                          className={engine === n ? "picked" : ""}
                          onClick={() => setEngine(n)}
                        >
                          {i ? <Cpu /> : <BrainCircuit />}
                          {i ? "Stockfish" : "Human-like"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="opponentSetup">
                    <button
                      className="matchName"
                      aria-label="Choose cat"
                      onClick={() => show("Choose opponent")}
                    >
                      <Opponent elo={elo} />
                      <div>
                        <small>
                          Opponent <ChevronDown />
                        </small>
                        <b>{catName(elo)}</b>
                      </div>
                    </button>
                    <Rating value={elo} onChange={setElo} />
                  </div>
                  <div>
                    <label>Play as</label>
                    <div className="choices">
                      {[
                        ["w", "White"],
                        ["random", "Random"],
                        ["b", "Black"],
                      ].map(([c, l]) => (
                        <button
                          key={c}
                          aria-label={l}
                          aria-pressed={color === c}
                          className={color === c ? "picked" : ""}
                          onClick={() => {
                            setColor(c);
                            setFlip(c === "b");
                            setSide(c === "b" ? "b" : "w");
                          }}
                        >
                          {c === "random" ? (
                            <Shuffle />
                          ) : (
                            <img src={"/" + setName + "/" + c + "K.svg"} />
                          )}
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="time">
                    <label>Time control</label>
                    <Clock3 />
                    <Select
                      aria-label="Time control"
                      value={time}
                      onChange={(e) => setTime(+e.target.value)}
                    >
                      {[0, 1, 3, 5, 10, 15, 30].map((t) => (
                        <option key={t} value={t}>
                          {t ? t + " minutes" : "Unlimited"}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <button className="primary start" onClick={begin}>
                    <Play fill="currentColor" />
                    Start game
                  </button>
                  {coached && (
                    <button
                      onClick={() => {
                        reset();
                        studyMode(true);
                      }}
                    >
                      Analysis board · PGN / FEN
                    </button>
                  )}
                </>
              ) : !training ? (
                historyPanel
              ) : puzzle ? (
                <>
                  <div className="row">
                    <h1>Puzzles</h1>
                    <strong>{rating} Elo</strong>
                  </div>
                  <Select
                    aria-label="Puzzle theme"
                    value={theme}
                    onChange={(e) => {
                      filter(e.target.value);
                      nextPuzzle(e.target.value);
                    }}
                  >
                    {[
                      "All themes",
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
                    ].map((s) => (
                      <option key={s} value={s}>
                        {s.replace(/([A-Z0-9])/g, " $1")}
                      </option>
                    ))}
                  </Select>
                  {task ? (
                    <>
                      <h2>{solved ? "Solved" : sides[side] + " to move"}</h2>
                      <div className="muted">
                        Puzzle {task.level} · Last move{" "}
                        {history.at(-1) || task.first}
                      </div>
                      {solved ? (
                        <p>{task.tags}</p>
                      ) : (
                        <button
                          className="secondary"
                          disabled={auto}
                          onClick={hintMe}
                        >
                          <Lightbulb />
                          {hint ? hintLabel : "Hint"}
                        </button>
                      )}
                      <button className="primary" onClick={() => nextPuzzle()}>
                        Next puzzle <ArrowRight />
                      </button>
                      {missed.length > 0 && (
                        <button
                          onClick={() => {
                            filter("All themes");
                            loadPuzzle(pool.find((a) => a[4] === missed[0]));
                          }}
                        >
                          Retry missed puzzles ({missed.length})
                        </button>
                      )}
                    </>
                  ) : (
                    "Loading…"
                  )}
                </>
              ) : task ? (
                <>
                  <button onClick={() => reset()}>
                    <ChevronLeft />
                    All courses
                  </button>
                  <h1>{task.name}</h1>
                  <p>{task.note}</p>
                  {solved ? (
                    <button
                      className="primary"
                      onClick={() =>
                        task.i < courses.length - 1
                          ? lesson(task.i + 1)
                          : reset()
                      }
                    >
                      Continue <ArrowRight />
                    </button>
                  ) : (
                    <button
                      disabled={auto}
                      onClick={hintMe}
                      className="secondary"
                    >
                      <Lightbulb />
                      {hint ? hintLabel : "Hint"}
                    </button>
                  )}
                </>
              ) : (
                <>
                  <h1>Courses</h1>
                  <div className="list">
                    {courses.map(([name], i) => (
                      <React.Fragment key={name}>
                        {[0, 5, 9, 11, 14].includes(i) && (
                          <label>
                            {
                              {
                                0: "Foundations",
                                5: "Openings",
                                9: "Tactics",
                                11: "Endgames",
                                14: "Advanced combinations",
                              }[i]
                            }
                          </label>
                        )}
                        <button onClick={() => lesson(i)}>
                          {name}
                          {done.includes(name) ? <Check /> : <ChevronRight />}
                        </button>
                      </React.Fragment>
                    ))}
                  </div>
                </>
              )}
            </div>
            <div className="saher">
              <Saher
                mood={
                  solved
                    ? "Solved"
                    : resultName ||
                      (coached ? feedback?.label : failed ? "Mistake" : null)
                }
              />
              <div>
                <b>Saher</b>{" "}
                <small>
                  {hint.length === 2
                    ? "Piece hint"
                    : hint
                      ? "Suggested move"
                      : "Coach"}
                </small>
                <p aria-live="polite">
                  {plan.drawing
                    ? "Tap a square to mark it red. Drag to draw an arrow. Repeat to erase."
                    : task?.note && !msg && !solved
                      ? "Follow the lesson on the board. I can show you the next move."
                      : advice}
                </p>
              </div>
            </div>
            {coach && (
              <div className="panel">
                <h2>Opening explorer</h2>
                <input
                  placeholder="Search openings"
                  value={search}
                  onChange={(e) => query(e.target.value)}
                />
                <div className="list short">
                  {Object.entries(book)
                    .filter(
                      ([p, [code, name]]) =>
                        (code + " " + name)
                          .toLowerCase()
                          .includes(search.toLowerCase()) &&
                        p.startsWith(history.join(" ") + (cursor ? " " : "")),
                    )
                    .slice(0, 30)
                    .map(([p, [code, name]]) => (
                      <button
                        key={p}
                        onClick={() => {
                          reset();
                          let g = new Chess();
                          let a = p.split(" ").map((m) => g.move(m).lan);
                          setBase(initial);
                          record(a);
                          seek(a.length);
                        }}
                      >
                        {code} · {name}
                      </button>
                    ))}
                </div>
              </div>
            )}
          </aside>
        </main>
      )}
      {modal && (
        <div className="back" onClick={() => show("")}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={modal}
            className="panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row">
              <h2>{modal}</h2>
              <Icon title="Close" onClick={() => show("")}>
                <X />
              </Icon>
            </div>
            {modal === "Choose opponent" ? (
              <div className="roster">
                {names.map((name, i) => {
                  const target = i * 50 + 200;
                  return (
                    <button
                      key={name}
                      className={target === elo ? "picked" : ""}
                      ref={(el) => {
                        if (el && target === elo)
                          el.scrollIntoView({ block: "nearest" });
                      }}
                      onClick={() => {
                        setElo(target);
                        show("");
                      }}
                    >
                      <Opponent elo={target} />
                      <b>{name}</b>
                      <small>{target} Elo</small>
                    </button>
                  );
                })}
              </div>
            ) : modal === "Leave game?" ? (
              <>
                <p>
                  Your moves will stay in Saved games for review. This game will
                  end.
                </p>
                <div className="seg">
                  <button onClick={() => show("")}>Keep playing</button>
                  <button
                    className="danger"
                    onClick={() =>
                      pendingTab ? navigate(pendingTab, true) : reset()
                    }
                  >
                    Leave game
                  </button>
                </div>
              </>
            ) : modal === "Resign game?" ? (
              <>
                <p>
                  This counts as a defeat. You can review your moves afterward.
                </p>
                <div className="seg">
                  <button onClick={() => show("")}>Keep playing</button>
                  <button
                    className="danger"
                    onClick={() => {
                      show("");
                      finish(sides[opposite(side)] + " wins by resignation");
                    }}
                  >
                    Resign
                  </button>
                </div>
              </>
            ) : resultName && modal === resultName ? (
              <>
                <div className="result">
                  <Saher mood={resultName} />
                  <div>
                    <strong>
                      {resultName === "Victory" ? (
                        <Trophy />
                      ) : resultName === "Defeat" ? (
                        <Frown />
                      ) : (
                        <Handshake />
                      )}
                      {resultReason}
                    </strong>
                    <p>{finalWords[resultName]}</p>
                  </div>
                </div>
                {!!moves.length && (
                  <button
                    className="primary"
                    onClick={() => {
                      show("");
                      openReport(current());
                    }}
                  >
                    Review game <ArrowRight />
                  </button>
                )}
                <div className="seg">
                  <button onClick={() => begin(true)}>
                    <RotateCcw />
                    Rematch
                  </button>
                  <button onClick={() => reset()}>New game</button>
                </div>
              </>
            ) : modal === "Clock running" ? (
              <p>Finish this timed game to review saved games.</p>
            ) : modal === "Saved games" ? (
              <div className="list saved">
                {games.length > 0 && <Trends games={games} />}
                {!games.length && (
                  <p>
                    Your Play and Coach games will appear here on this device.
                  </p>
                )}
                {games.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => {
                      show("");
                      openReport(g);
                      window.scrollTo(0, 0);
                    }}
                  >
                    <span>
                      {g.tab} · {g.opponent || catName(g.elo)} · {g.elo}
                      <br />
                      <small>
                        {new Date(g.id).toLocaleString()} ·{" "}
                        {Math.ceil(g.moves.length / 2)} moves
                        <br />
                        {g.outcome || "Unfinished"} · {g.rows?.length || 0}/
                        {g.moves.length} graded
                      </small>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
              </div>
            ) : modal === "Settings" ? (
              <>
                <label>
                  Board{" "}
                  <Select
                    value={palette}
                    onChange={(e) => setPalette(e.target.value)}
                  >
                    {["Olive", "Sage", "Slate", "Walnut"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </Select>
                </label>
                <label>
                  Pieces
                  <Select
                    value={setName}
                    onChange={(e) => choosePieces(e.target.value)}
                  >
                    <option value="flat">Flat</option>
                    <option value="polar">Polar</option>
                    <option value="pieces">Classic</option>
                  </Select>
                </label>
                <label>
                  Evaluation bar
                  <input
                    type="checkbox"
                    checked={meter}
                    onChange={() => toggleMeter(!meter)}
                  />
                </label>
                <label>
                  Coordinates
                  <input
                    type="checkbox"
                    checked={coords}
                    onChange={() => setCoords(!coords)}
                  />
                </label>
                <label>
                  Stockfish depth limit{" "}
                  <Select
                    value={depth}
                    onChange={(e) => setDepth(+e.target.value)}
                  >
                    {[8, 12, 14, 16, 20, 24].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </Select>
                </label>
                <label>
                  Analysis lines{" "}
                  <Select
                    value={lines}
                    onChange={(e) => setLines(+e.target.value)}
                  >
                    {[1, 2, 3, 4].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </Select>
                </label>
                <p>
                  Search stops at the depth limit or time budget. Elo settings
                  are approximate.
                </p>
                <a href="https://github.com/Sam4d/sq64">Source and credits</a>
              </>
            ) : modal === "Position" ? (
              <>
                <textarea
                  rows={5}
                  aria-label="PGN or FEN"
                  value={fen}
                  onChange={(e) => input(e.target.value)}
                />
                <button onClick={() => navigator.clipboard.writeText(fen)}>
                  <Copy />
                  Copy
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    try {
                      if (fen.trim().split(/\s+/)[0].split("/").length === 8) {
                        let g = new Chess(fen.trim());
                        const king = g
                          .board()
                          .flat()
                          .find((p) => p?.type === "k" && p.color !== g.turn());
                        if (!king || g.isAttacked(king.square, g.turn()))
                          throw Error();
                        reset(g.fen(), g.turn());
                      } else {
                        let g = new Chess();
                        g.loadPgn(fen.trim());
                        let seq = g.history({ verbose: true });
                        if (!seq.length) throw Error();
                        reset(seq[0].before);
                        record(seq.map((a) => a.lan));
                        seek(seq.length);
                      }
                      show("");
                    } catch {
                      alert("Invalid FEN or PGN");
                    }
                  }}
                >
                  Load position
                </button>
              </>
            ) : (
              <>
                <Rating
                  label="Puzzle rating"
                  value={rating}
                  onChange={(v) => {
                    rate(v);
                    if (puzzle && pool.length) nextPuzzle(theme, v);
                  }}
                />
                <p>
                  {done.length} of {courses.length} lessons complete
                </p>
                <p>{seen.length} puzzles solved</p>
                <small>Saved on this browser</small>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
