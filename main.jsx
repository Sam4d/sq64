import { connectFriends, watchFriends } from "./friends";
import { startProgress, syncProgress, defaults } from "./progress";
import { PieceSet } from "./pieces";
import Account from "./Account";
import { authReady, openProfile } from "./identity";
import { Training } from "./Training";
import { Storage, Share } from "./Extra";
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
  UsersRound,
  ChartNoAxesCombined,
  Eye,
  EyeOff,
  Moon,
  Sun,
  History,
  Puzzle,
  GraduationCap,
  BookOpen,
  Settings,
  Volume2,
  VolumeX,
  FlipVertical2,
  Play,
  Infinity as Unlimited,
  Lightbulb,
  Undo2,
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
import "@fontsource-variable/archivo";
import "@fontsource/courier-prime/latin-400.css";
import "@fontsource/courier-prime/latin-700.css";
import "@fontsource/ibm-plex-serif/latin-500.css";
import "./style.css";
import { Evaluation } from "./Evaluation";
import { comment, verdict, finalWords } from "./dialogue";
import { unlock, soundMove, cue, enableSounds } from "./sound";
import Board, { pieceName, PlanTools, usePlan } from "./Board";
import { Opponent, catName, names } from "./Opponent";
import Saher from "./Saher";
import Review from "./Review";
import { Badge, ResultCard } from "./PostGame";
import { timeline, useGrades } from "./analysis";
import { archive } from "./archive";
import { puzzleUpdate } from "./strength";
import {
  Engine,
  withinTolerance,
  fish,
  warmMaia,
  warmOpponent,
} from "./engine";
import { courses } from "./courses";

import {
  read,
  write,
  restore,
  nextClock,
  timeout,
  reviewQueue,
  scheduleAttempt,
  sides,
  opposite,
} from "./rules.js";
import { clue, cheers, oops, tipAt, nudge, lessonStep } from "./dialogue";
import { trackMaia } from "./engine";
import {
  Catalog,
  Lesson,
  explainAlternative,
  startLesson,
} from "./CoursesPanel";
import { PuzzlePanel, personalPuzzles, usePuzzlePicker } from "./Puzzles";
import { SavedGames } from "./GameTools";

import { PlaySetup, useTurns } from "./Play";
import {
  Appearance,
  resolveBoard,
  Preferences,
  Icon,
  Rating,
  SoundPreview,
} from "./Settings";
import "./learning.css";
import "./saher.css";
import "./phone.css";
import { StudyTools, StudyExport, useStudy } from "./StudyTools";
import "./focus.css";
import "./postgame.css";
import "./interaction.css";
import "./swiss.css";
import { Material, materialAt } from "./Material";
const phoneScreen = window.matchMedia(
  "(max-width:850px) and (orientation:portrait), (max-width:600px)",
);
function saved(name, value) {
  const [v, set] = state(() => read(name, value));
  effect(() => write(name, v), [v]);
  effect(() => {
    if (!Object.hasOwn(defaults, name)) return;
    const restore = ({ detail }) => {
      if (detail.key === name) set(detail.value);
    };
    window.addEventListener("sq64-restore", restore);
    return () => window.removeEventListener("sq64-restore", restore);
  }, [name]);
  return [v, set];
}
const nav = {
  Play: ChessKnight,
  Puzzles: Puzzle,
  Coach: GraduationCap,
  Courses: BookOpen,
};
const initial = new Chess().fen();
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
function route() {
  return (
    Object.keys(nav).find(
      (t) => t.toLowerCase() === location.hash.slice(1).toLowerCase(),
    ) || "Play"
  );
}
let resume, playerInitial;
const dayKey = () => new Date().toLocaleDateString("sv-SE");
function App() {
  effect(() => {
    syncProgress();
  }, []);
  // Earlier releases wrote the old Flat default on first visit.
  const [setName, choosePieces] = state(() => {
    const old = read("pieceSet", "icy_sea");
    return old === "flat" && !read("icySeaInstalled", false) ? "icy_sea" : old;
  });
  effect(() => {
    write("pieceSet", setName);
    write("icySeaInstalled", true);
  }, [setName]);
  return (
    <PieceSet.Provider value={setName}>
      <Trainer {...{ setName, choosePieces }} />
    </PieceSet.Provider>
  );
}
function Trainer({ setName, choosePieces }) {
  const [invited, notifyInvite] = state(false);
  effect(
    () =>
      watchFriends((table, row, incoming) => {
        if (
          incoming &&
          (table === "sq_matches" ? row.state === "invited" : !row.accepted)
        )
          notifyInvite(true);
      }),
    [],
  );
  const [phone, setPhone] = state(phoneScreen.matches);
  effect(() => {
    const update = () => setPhone(phoneScreen.matches);
    phoneScreen.addEventListener("change", update);
    return () => phoneScreen.removeEventListener("change", update);
  }, []);
  effect(() => {
    const err = () => say("Game saved locally. History sync paused.");
    window.addEventListener("sync-error", err);
    if (new URLSearchParams(location.search).has("friends") && !openProfile)
      show("Friends");
    if (openProfile) {
      show("Your progress");
      const url = new URL(location.href);
      for (const param of [
        "code",
        "error",
        "error_code",
        "error_description",
        "profile",
      ])
        url.searchParams.delete(param);
      if (new URLSearchParams(url.hash.slice(1)).has("error")) url.hash = "";
      window.history.replaceState(null, "", url);
    }
    return () => window.removeEventListener("sync-error", err);
  }, []);
  const [lab, launch] = state(null),
    [pickedOpening, chooseOpening] = state(""),
    [drawReason, drawMessage] = state("");
  const shared = useRef(new URLSearchParams(location.search));
  effect(() => {
    const fen = shared.current.get("fen");
    if (fen && tab === "Coach") {
      try {
        const g = new Chess(fen);
        if (
          g.isAttacked(
            g.findPiece({ type: "k", color: opposite(g.turn()) })[0],
            g.turn(),
          )
        )
          throw Error();
        reset(g.fen(), g.turn());
        studyMode(true);
      } catch {
        say("Invalid shared position.");
      }
    }
    if (fen || shared.current.has("puzzle"))
      window.history.replaceState(null, "", location.pathname + location.hash);
  }, []);
  const [checking, setChecking] = state(false),
    judge = useRef(new Engine()),
    [caution, toggleCaution] = saved("caution", false),
    [proposal, propose] = state("");
  const [tab, setTab] = state(route),
    [modal, show] = state(""),
    [elo, setElo] = saved("elo", 1200),
    [rating, rate] = saved("rating", 1000),
    [botPace, setBotPace] = saved("botPace", "Natural"),
    [engine, setEngine] = saved("engine", "Maia"),
    [color, setColor] = state(resume?.side ?? "w"),
    [side, setSide] = state(resume?.side ?? "w"),
    [flip, setFlip] = state(resume?.side === "b"),
    [time, setTime] = state(resume?.time ?? 0),
    [inc, setInc] = state(resume?.inc ?? 0),
    [clocks, clock] = state(resume?.bank ?? {}),
    [active, start] = state(!!resume),
    [end, finish] = state(""),
    [sound, mute] = saved("sound", true),
    [coords, setCoords] = saved("coords", true),
    [depth, setDepth] = saved("depth", 14),
    [lines, setLines] = saved("lines", 2),
    [palette, setPalette] = saved("swissBoardPalette", "Auto");
  const [base, setBase] = state(resume?.base ?? initial),
    [moves, record] = state(resume?.moves ?? []),
    [cursor, seek] = state(resume?.moves.length ?? 0),
    [hint, arrow] = state(""),
    [suggestion, suggest] = state(""),
    [msg, say] = state(""),
    [analysis, result] = state([]),
    [fallback, warn] = state(false),
    [thinking, busy] = state(false);
  const [missed, review] = saved("missed", []);
  const [book, library] = state({}),
    [theme, filter] = state("All themes"),
    [task, assign] = state(null),
    [done, complete] = saved("done", []),
    [seen, remember] = saved("seen", []),
    [failed, fail] = state(false),
    [search, query] = state(""),
    [fen, input] = state("");
  const [night, dark] = saved("night", false);
  const [menu, expand] = state(false),
    [meter, toggleMeter] = saved("gameMeter", false);
  const [pendingTab, queueTab] = state("");
  const [study, studyMode] = state(false),
    [report, openReport] = state(null),
    [games, listGames] = state([]),
    [storageError, storageFail] = state(false);
  effect(() => {
    const log = read("ratingLog", []);
    if (
      (log.length || rating !== 1000) &&
      log.at(-1)?.split(":")[1] !== String(rating)
    )
      write("ratingLog", [...log.slice(-364), Date.now() + ":" + rating]);
  }, [rating]);
  const id = useRef(resume?.id ?? Date.now()),
    stamp = useRef(Date.now()),
    bank = useRef(clocks),
    timed = useRef(resume?.timed ?? []);
  const [flagDraw, flag] = state(false),
    [wrong, bounce] = state(null),
    [premove, pre] = state(""),
    [loading, progress] = state("idle");
  const [schedule, scheduleSet] = saved("schedule", {}),
    [daily, setDaily] = saved("daily", {}),
    [repertoire, saveLines] = saved("repertoire", []);
  const [session, dailyMode] = state(false),
    [attempts, count] = state(0);
  const today = Array.isArray(daily[dayKey()]) ? daily[dayKey()] : [];
  const due = useMemo(
    () =>
      reviewQueue(
        [
          ...new Set([
            ...missed,
            ...Object.keys(schedule).filter(
              (k) => schedule[k]?.streak > 0 && schedule[k]?.streak < 4,
            ),
          ]),
        ],
        schedule,
      ),
    [schedule, missed, tab, task],
  );
  const personal = useMemo(
    () => (tab === "Puzzles" ? personalPuzzles(games) : []),
    [games, tab],
  );
  effect(() => trackMaia(progress), []);
  effect(() => {
    if (tab === "Courses" || tab === "Puzzles")
      archive()
        .then(listGames)
        .catch(() => storageFail(true));
  }, [tab, report]);
  effect(() => {
    if (!wrong) return;
    const timer = setTimeout(() => bounce(null), 470);
    return () => clearTimeout(timer);
  }, [wrong]);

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
  const visible = useMemo(
    () => (cursor === all.length ? all : all.slice(0, cursor)),
    [all, cursor],
  );
  const game = useMemo(
    () => new Chess(visible.at(-1)?.after || base),
    [base, visible],
  );
  const material = useMemo(() => materialAt(game, visible), [game, visible]);
  const plan = usePlan(game);
  const repetition = useMemo(() => {
    // A repetition must have the same player to move. Irreversible moves
    // also bound the search, even late in a long game.
    if (visible.length < 8) return false;
    const key = (fen) =>
      fen.slice(0, fen.lastIndexOf(" ", fen.lastIndexOf(" ") - 1));
    const target = key(game.fen());
    let count = 1;
    for (let i = visible.length - 1; i >= 0; i--) {
      const m = visible[i];
      if (m.piece === "p" || m.captured) break;
      if (
        (visible.length - i) % 2 === 0 &&
        key(m.before) === target &&
        ++count === 3
      )
        return true;
    }
    return false;
  }, [visible, game, base]);
  const history = useMemo(() => visible.map((m) => m.san), [visible]);
  const grades = useGrades(all, book, active);
  const lastMine = all.findLastIndex((m, i) => m.color === side && i < cursor);
  const feedback = grades[lastMine];
  const turn = game.turn(),
    past = cursor < moves.length,
    over = useMemo(() => game.isGameOver() || repetition, [game, repetition]),
    setup = play && !active;
  const waiting =
    active &&
    !over &&
    !end &&
    side !== turn &&
    engine === "Maia" &&
    loading !== "ready" &&
    loading !== "failed";
  const paused = useRef(false);
  React.useLayoutEffect(() => {
    if (paused.current && !waiting) stamp.current = Date.now();
    paused.current = waiting;
  }, [waiting]);
  effect(() => {
    setChecking(false);
    propose("");
    return () => judge.current.dispose();
  }, [game, task, tab, end]);
  const solved =
      task &&
      (task.drill
        ? task.hold
          ? over && !game.isCheckmate()
          : game.isCheckmate() && turn !== side
        : cursor === task.line.length),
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
    (!past || coach) &&
    !wrong &&
    !checking &&
    (coach ||
      (play && !(setup && pickedOpening) && side === turn) ||
      (task && !solved && !auto));
  effect(() => {
    if (active && !past && over && !end) finish(outcome);
  }, [active, past, over, end, outcome]);
  const resultName = verdict(end, side);
  const resultReason =
    end !== "Draw"
      ? end
      : drawReason ||
        (flagDraw
          ? "Time expired · Opponent has only a king"
          : repetition
            ? "Threefold repetition"
            : game.isStalemate()
              ? "Stalemate"
              : game.isInsufficientMaterial()
                ? "Insufficient material"
                : "Fifty-move rule");
  React.useLayoutEffect(() => {
    enableSounds(sound);
  }, [sound]);
  effect(() => {
    if (premove) cue("premove");
  }, [premove]);
  const warnedGame = useRef(null);
  effect(() => {
    const left = clocks[side];
    if (
      active &&
      time &&
      !outcome &&
      turn === side &&
      left > 0 &&
      left <= 10 &&
      warnedGame.current !== id.current
    ) {
      warnedGame.current = id.current;
      cue("tenseconds");
    }
  }, [active, time, outcome, turn, side, clocks]);
  const announced = useRef(null);
  effect(() => {
    if (!active || !resultName || announced.current === id.current) return;
    announced.current = id.current;
    cue("game-end");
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
      time,
      inc,
      timed: timed.current,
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
  effect(() => {
    if (active && !end && !over)
      write("live", {
        id: id.current,
        tab,
        side,
        time,
        inc,
        elo,
        engine,
        moves,
        bank: bank.current,
        stamp: stamp.current,
        paused: waiting,
        base,
        timed: timed.current,
      });
    else if (active || read("live", {}).id === id.current) write("live", null);
  }, [active, end, moves, over, waiting, engine]);
  effect(() => {
    const onHash = () => {
      if (location.hash === "#games") {
        historyList();
        return;
      }
      const name = route();
      if (active && !outcome && name !== tab)
        window.history.replaceState(null, "", "#" + tab.toLowerCase());
      navigate(name);
    };
    const keys = (e) => {
      if (
        modal ||
        menu ||
        report ||
        e.target.matches("input,select,textarea,[contenteditable]")
      )
        return;
      if (e.key === "Escape") pre("");
      if (training || (active && time && !outcome)) return;
      const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (d) {
        e.preventDefault();
        clear();
        navigateMoves(Math.min(moves.length, Math.max(0, cursor + d)));
      }
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("keydown", keys);
    };
  });
  effect(() => {
    if (modal === "Friends" || modal === "Your progress") notifyInvite(false);
  }, [modal, invited]);
  const previousModal = useRef("");
  effect(() => {
    if (location.hash === "#games") historyList();
  }, []);
  effect(() => {
    if (
      modal !== "Saved games" &&
      location.hash === "#games" &&
      previousModal.current === "Saved games"
    )
      window.history.replaceState(null, "", "#" + tab.toLowerCase());
    previousModal.current = modal;
  }, [modal]);

  async function historyList() {
    if (active && time && !outcome) {
      if (location.hash === "#games")
        window.history.replaceState(null, "", "#" + tab.toLowerCase());
      show("Clock running");
      return;
    }
    try {
      listGames((await archive()).reverse());
      if (location.hash !== "#games")
        window.history.pushState(null, "", "#games");
      show("Saved games");
    } catch {
      storageFail(true);
    }
  }
  effect(() => {
    if (engine === "Maia" && play && !navigator.connection?.saveData)
      warmMaia();
    if (engine === "Stockfish" && play && !navigator.connection?.saveData)
      warmOpponent();
  }, [engine, play]);
  effect(() => {
    document.documentElement.dataset.mode = night ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]').content = night
      ? "#101013"
      : "#e4e4e4";
  }, [night]);
  const log = useRef();
  const explorer = useMemo(() => {
    const rows = [];
    if (!coach || base !== initial) return rows;
    const distinct = new Set();
    const prefix = history.length ? history.join(" ") + " " : "";
    const q = search.toLowerCase();
    for (const p in book) {
      if (!p.startsWith(prefix)) continue;
      const label = book[p].join(" ").toLowerCase();
      const next = p.slice(prefix.length).split(" ", 1)[0];
      if (!label.includes(q) || distinct.has(label + next)) continue;
      distinct.add(label + next);
      rows.push([p, book[p], next]);
      if (rows.length === 30) break;
    }
    return rows;
  }, [coach, history, search, book, base]);
  const opening = useMemo(() => {
    let key = "",
      last;
    for (const san of history) {
      key += (key ? " " : "") + san;
      if (book[key]) last = book[key];
    }
    return last;
  }, [history, book]);
  effect(() => {
    document.querySelector("main:not(.review) aside")?.scrollTo(0, 0);
  }, [tab, task, active]);
  effect(() => {
    fetch("/book.json")
      .then((r) => r.json())
      .then(library)
      .catch(() => say("Opening library unavailable."));
  }, []);
  effect(() => {
    const box = log.current,
      btn = box?.children[cursor - 1];
    if (!btn) return;
    const frame = requestAnimationFrame(() => {
      if (box.scrollWidth > box.clientWidth)
        box.scrollLeft = btn.offsetLeft - box.offsetLeft - box.clientWidth / 2;
      if (box.scrollHeight > box.clientHeight)
        box.scrollTop = btn.offsetTop - box.offsetTop - box.clientHeight / 2;
    });
    return () => cancelAnimationFrame(frame);
  }, [moves, cursor, grades]);
  function navigateMoves(next) {
    const m = all[next > cursor ? next - 1 : cursor - 1];
    if (next !== cursor && m) soundMove(m, m.color === side);
    seek(next);
  }
  function clear() {
    petSaher(0);
    arrow("");
    suggest("");
    say("");
    result([]);
    busy(false);
  }
  const [branches, branch] = state([]);
  function saveBranch(next) {
    const key = moves.join(" "),
      target = next.join(" ");
    if (!moves.length || key === target) return;
    branch((old) =>
      [
        { key, moves, all },
        ...old.filter((line) => line.key !== key && line.key !== target),
      ].slice(0, 12),
    );
  }
  function explore(next, restoring = false) {
    clear();
    if (past || restoring) saveBranch(next);
    record(next);
    seek(next.length);
  }
  function reset(f = initial, c = "w", t = null) {
    branch([]);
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
    bank.current = {};
    timed.current = [];
    flag(false);
    drawMessage("");
    bounce(null);
    pre("");
    count(0);
    query("");
  }
  function navigate(name, confirmed = false) {
    expand(false);
    launch(null);
    if (name === tab) {
      if (tab === "Courses") reset();
      show("");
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
    dailyMode(false);
    filter("All themes");
    setTab(name);
    if (route() !== name)
      window.history.pushState(null, "", "#" + name.toLowerCase());
    show("");
  }
  function begin(event, swap = false) {
    // A direct opening move already has its own sound.
    if (event) cue("game-start");
    const c = swap
      ? opposite(side)
      : color === "random"
        ? event && Math.random() < 0.5
          ? "b"
          : "w"
        : color;
    id.current = Date.now();
    const opening = new Chess();
    if (pickedOpening)
      for (const san of pickedOpening.split(" ")) opening.move(san);
    reset(active ? base : opening.fen(), c);
    stamp.current = Date.now();
    bank.current = { w: time * 60, b: time * 60 };
    clock(bank.current);
    start(true);
  }
  function expire() {
    const decision = timeout(game, turn);
    flag(decision === "Draw");
    finish(decision);
  }
  function commit(m, candidate) {
    if ((active || setup) && time) {
      if (paused.current) stamp.current = Date.now();
      const now = Date.now(),
        remaining = nextClock(bank.current[turn], stamp.current, inc, now);
      if (!remaining) {
        expire();
        return;
      }
      if (remaining - inc <= Math.min(time * 6, 30))
        timed.current = [...timed.current, cursor];
      bank.current = { ...bank.current, [turn]: remaining };
      clock(bank.current);
      stamp.current = now;
    }
    clear();
    const a = candidate ?? new Chess(game.fen()).move(m);
    // Preserve the verbose move for timeline() instead of making it twice.
    previous.current = [...visible, a];
    // A live checkmate is announced once by the result effect.
    if (!(active || setup) || !a.san.endsWith("#"))
      soundMove(a, a.color === side);
    const next = [...moves.slice(0, cursor), a.lan];
    if (coach && past && moves[cursor] !== a.lan) saveBranch(next);
    record(coach && past && moves[cursor] === a.lan ? moves : next);
    seek(cursor + 1);
  }
  function move(m, approved = false, candidate) {
    petSaher(0);
    if (!enabled) return;
    if (active && caution && !approved) {
      const g = new Chess(game.fen());
      g.move(m);
      if (!g.isGameOver()) {
        setChecking(true);
        say("Checking for blunders…");
        const engine = judge.current;
        engine.search(game.fen(), 10, 20, 1, 210, (_, lines) => {
          const best = lines[0];
          if (!best || best.moves[0] === m) {
            setChecking(false);
            commit(m);
            return;
          }
          engine.search(g.fen(), 10, 20, 1, 210, (_, replies) => {
            setChecking(false);
            if (best.cp + replies[0]?.cp >= 160) {
              propose(m);
              say(
                "That move may lose ground. Check their reply before you commit.",
              );
              show("Blunder check");
            } else commit(m);
          });
        });
        return;
      }
    }
    if (setup) begin();
    if (task && !task.drill) {
      const a = candidate ?? new Chess(game.fen()).move(m);
      if (
        !approved &&
        a.lan !== task.line[cursor] &&
        !(puzzle && a.san.endsWith("#") && cursor === task.line.length - 1)
      ) {
        const after = new Chess(a.after);
        function feedback(reply) {
          if (!puzzle) return explainAlternative(a, task, cursor);
          const response = reply ? new Chess(a.after).move(reply) : null;
          const comment =
            oops[(attempts + cursor + (task.level ?? 0)) % oops.length];
          const detail = response
            ? "They can reply " +
              response.san +
              (response.captured
                ? " and take your " + pieceName[response.captured] + "."
                : ".")
            : after.isDraw()
              ? "That ends in a draw."
              : nudge(game, cursor + 1);
          return a.san + "? " + comment + " " + detail;
        }
        function reject(reply) {
          miss();
          bounce(a);
          count((n) => n + 1);
          soundMove(a);
          const message = feedback(reply);
          say(message);
          return message;
        }
        if (!puzzle || !task.personal) {
          const message = reject();
          if (puzzle && !after.isGameOver()) {
            judge.current.search(a.after, 11, 20, 1, 300, (_, lines) => {
              const reply = lines[0]?.moves[0];
              if (reply)
                say((previous) =>
                  previous === message ? feedback(reply) : previous,
                );
            });
          }
          return;
        }
        function decide(cp, reply) {
          setChecking(false);
          if (task.personal && withinTolerance(task.baseline, cp))
            move(m, true);
          else if (task.personal && cp == null)
            say("I couldn’t check that move. Try again.");
          else reject(reply);
        }
        if (after.isGameOver()) decide(after.isCheckmate() ? -10000 : 0);
        else {
          setChecking(true);
          say("Checking their reply…");
          judge.current.search(a.after, 11, 20, 1, 300, (_, lines) =>
            decide(lines[0]?.cp, lines[0]?.moves[0]),
          );
        }
        return;
      }
      if (cursor + 1 === task.line.length) {
        if (puzzle) {
          if (!seen.includes(task.id)) remember([...seen, task.id]);
          if (!today.includes(task.id))
            setDaily({ ...daily, [dayKey()]: [...today, task.id] });
          if (!failed) {
            if (!task.personal && !seen.includes(task.id))
              rate(puzzleUpdate(rating, task.level, true));
            review(missed.filter((id) => id !== task.id));
            if (schedule[task.id]) {
              const next = scheduleAttempt(schedule[task.id], true);
              scheduleSet({ ...schedule, [task.id]: next });
            }
          }
        } else complete([...new Set([...done, task.name])]);
      }
    }
    commit(m, candidate);
  }
  useTurns({
    waiting,
    active,
    time,
    end,
    over,
    bank,
    turn,
    stamp,
    clock,
    expire,
    game,
    premove,
    side,
    outcome,
    pre,
    commit,
    say,
    task,
    auto,
    solved,
    done,
    complete,
    cursor,
    past,
    finish,
    depth,
    elo,
    engine,
    botPace,
    warn,
  });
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
    say(clue(game.get(square).type, square));
  }
  function miss() {
    if (puzzle && !failed) {
      if (!task.personal) rate(puzzleUpdate(rating, task.level, false));
      review([...missed.filter((id) => id !== task.id), task.id]);
      scheduleSet({ ...schedule, [task.id]: scheduleAttempt(null, false) });
    }
    fail(true);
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
    if (checking) return;
    petSaher(0);
    if (hint.length === 2) {
      arrow(suggestion);
      say(explanation(game, suggestion));
      return;
    }
    if (hint) {
      clear();
      return;
    }
    if (task && !task.drill) {
      pieceHint(task.line[cursor]);
      if (puzzle) miss();
    } else busy(true);
  }
  const {
    nextPuzzle,
    loading: puzzleLoading,
    error: puzzleError,
  } = usePuzzlePicker({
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
  });
  const libraryState = useRef({});
  function lesson(i, sequence) {
    startLesson(i, reset, sequence);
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
        {active && <Material color={c} {...material[c]} />}
        {active && !outcome && turn === c && <i className="dot" />}
        {c === (flip ? "b" : "w") && <PlanTools plan={plan} />}
        {setup && me ? (
          <button
            className="openingButton"
            title="Choose opening"
            aria-label="Choose opening"
            onClick={() => show("Opening")}
          >
            <BookOpen />
            {pickedOpening ? "Custom" : "Opening"}
          </button>
        ) : (
          <div className={"clock " + (active && turn === c ? "running" : "")}>
            {training ? (
              <small>
                {puzzle
                  ? me
                    ? "You"
                    : task?.personal
                      ? "Review"
                      : (task?.level ?? "…")
                  : me
                    ? "You"
                    : task?.drill
                      ? "Engine"
                      : "Lesson"}
              </small>
            ) : time && play ? (
              Math.floor(seconds / 60) +
              ":" +
              String(seconds % 60).padStart(2, "0")
            ) : (
              <Unlimited />
            )}
          </div>
        )}
      </div>
    );
  }
  const [pet, petSaher] = state(0);
  effect(() => {
    if (!pet) return;
    const timer = setTimeout(() => petSaher(0), 5200);
    return () => clearTimeout(timer);
  }, [pet]);
  const taps = useRef(0);
  const inGame = active && !outcome && !report;
  const quiet = active && tab === "Play" && !outcome;
  const [engineOn, switchEngine] = state(true);
  const quietIdle =
    quiet &&
    !msg &&
    !hint &&
    !thinking &&
    !waiting &&
    !fallback &&
    !premove &&
    !plan.drawing &&
    !pet;
  const advice = quietIdle
    ? ""
    : active &&
        turn !== side &&
        engine === "Maia" &&
        typeof loading === "number"
      ? "Loading Maia · " +
        loading +
        "%" +
        (loading === 100 ? " · Starting the engine…" : "")
      : fallback && active
        ? "Maia couldn’t reply. Stockfish covered that turn."
        : premove
          ? "Premove " + premove + " queued. Tap the board to cancel."
          : thinking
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
                ? cheers[(seen.length + done.length) % cheers.length]
                : lessonStep(task, cursor, game, pieceName) ||
                  (puzzle
                    ? nudge(game, cursor + (task?.level ?? 0))
                    : coach
                      ? engineOn
                        ? "Tap a score for an arrow, or play a line. I’ll remember the detours."
                        : "Stockfish is off. Let’s see what you can find on your own."
                      : setup
                        ? coached
                          ? "I’ll grade every move. Yes, even the ones you call “creative.”"
                          : "Your move. Try to keep both rooks this time."
                        : outcome
                          ? "Let’s review the turning points together."
                          : nudge(game, cursor)));
  const studyResult = useStudy(
    coach ? game.fen() : "",
    coach && engineOn && !over && !report,
    depth,
    lines,
  );
  const stripAbove = phone && quiet;
  const moveStrip =
    setup || training ? null : (
      <div className="moves" ref={log}>
        {all.map(({ san: s }, i) => (
          <button
            disabled={active && !!time && !outcome}
            key={i}
            className={cursor === i + 1 ? "picked" : ""}
            onClick={() => {
              clear();
              navigateMoves(i + 1);
            }}
          >
            {(all[i].color === "w" || i === 0) && (
              <small>
                {all[i].before.split(" ")[5]}
                {all[i].color === "w" ? "." : "…"}
              </small>
            )}
            {s}
            {coached && <Badge label={grades[i]?.label} />}
          </button>
        ))}
      </div>
    );
  const historyPanel =
    setup || training ? null : (
      <>
        <div className="row positionHeader">
          <h2>
            {coach && <i className={"toMove " + turn} />}
            {outcome || sides[turn] + " to move"}
          </h2>
          {coach && <PlanTools plan={plan} />}
          <Icon title="Flip board" onClick={() => setFlip(!flip)}>
            <FlipVertical2 />
          </Icon>
        </div>
        <div className="muted">
          {opening?.join(" · ") || "Starting position"}
        </div>
        {!stripAbove && moveStrip}
        <div className="row controls">
          {(!active || !time || outcome) && (
            <>
              <button
                aria-label="Previous move"
                disabled={!cursor}
                onClick={() => {
                  clear();
                  navigateMoves(cursor - 1);
                }}
              >
                <ChevronLeft />
              </button>
              <button
                aria-label="Next move"
                disabled={!past}
                onClick={() => {
                  clear();
                  navigateMoves(cursor + 1);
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
                navigateMoves(moves.length);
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
                  if (coach) saveBranch(moves.slice(0, i));
                  record(moves.slice(0, i));
                  navigateMoves(i);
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
        {waiting && (
          <button className="primary" onClick={() => setEngine("Stockfish")}>
            Play Stockfish now
          </button>
        )}
        {!waiting && !over && !end && active && !past && (
          <button
            className="primary"
            disabled={thinking || (active && !enabled)}
            onClick={hintMe}
          >
            {hint.length === 2 ? <Eye /> : hint ? <EyeOff /> : <Lightbulb />}
            {hintLabel}
          </button>
        )}
        {hint.length > 2 &&
          analysis.map((a, i) => (
            <div className="variation" key={i}>
              <b>{a.score}</b> {line(game.fen(), a.moves.slice(0, 5))}
            </div>
          ))}
        {coach && (
          <StudyTools
            {...{
              result: studyResult,
              engineOn,
              toggle: () => {
                clear();
                switchEngine(!engineOn);
              },
              over,
              hint,
              lines,
              setLines,
              depth,
              setDepth,
              moves,
              branches,
            }}
            follow={(path) => explore([...moves.slice(0, cursor), ...path])}
            restore={(i) => explore(branches[i].moves, true)}
            preview={(m) => {
              if (hint === m) clear();
              else {
                arrow(m);
                say(explanation(game, m));
              }
            }}
          />
        )}
        <details
          className="extraActions"
          open={!quiet && !coach}
          key={String(quiet)}
        >
          <summary>{coach ? "Board tools" : "More actions"}</summary>
          <div>
            {coach && <StudyExport {...{ base, game, moves }} />}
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
            <Share game={game} />
            {active && !past && !outcome && turn === side && (
              <button
                className="offer"
                onClick={() => {
                  cue("drawoffer");
                  const score = grades[cursor - 1]?.score;
                  if (
                    cursor >= 16 &&
                    Number.isFinite(score) &&
                    (side === "w" ? score : -score) >= -35
                  ) {
                    drawMessage("Draw by agreement");
                    finish("Draw");
                  } else
                    say(
                      "Draw declined. I need an evaluated position after move eight and a reason to stop playing.",
                    );
                }}
              >
                Offer draw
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
          </div>
        </details>
      </>
    );
  const aboveBoard = phone && !setup && !quiet;
  const showEvaluation = training
    ? aboveBoard && task && (!navigator.connection?.saveData || meter)
    : coach
      ? engineOn
      : meter || (phone && coached && active);
  const evaluation = showEvaluation && (
    <Evaluation
      game={game}
      flip={flip}
      live={training}
      draw={over && !game.isCheckmate()}
      score={
        coach
          ? studyResult?.candidates[0]?.score
          : !cursor
            ? 0
            : grades[cursor - 1]?.score
      }
    />
  );
  const portrait = (
    <div className="saher">
      <Saher
        speech={pet || advice}
        onTap={() => petSaher(++taps.current)}
        mood={
          pet
            ? "Pet"
            : hint
              ? "Hint"
              : wrong
                ? "Mistake"
                : solved
                  ? "Solved"
                  : resultName ||
                    (coached ? feedback?.label : failed ? "Mistake" : null)
        }
      />
      <div className="speechBubble">
        <b>Saher</b>{" "}
        <small>
          {pet
            ? "Saher says"
            : hint.length === 2
              ? "Piece hint"
              : hint
                ? "Suggested move"
                : "Tap for a tip"}
        </small>
        <p aria-live="polite" key={String(pet || advice)}>
          {plan.drawing
            ? "Tap a square to mark it red. Drag to draw an arrow. Repeat to erase."
            : pet
              ? tipAt(pet)
              : advice}
        </p>
      </div>
    </div>
  );
  return (
    <div
      className={"app" + (inGame ? " inGame" : "") + (menu ? " expanded" : "")}
      data-theme={resolveBoard(palette, night)}
      onKeyDown={() => {
        if (sound) unlock();
      }}
      onTouchEnd={() => {
        if (sound) unlock();
      }}
      onPointerDown={() => {
        if (sound) unlock();
      }}
    >
      <div className="mobileBar" inert={!!modal || menu}>
        <Icon title="Navigation" onClick={() => expand(true)}>
          <Menu />
        </Icon>
        <button
          className="logo"
          aria-label="Rooked home"
          onClick={() => navigate("Play")}
        >
          <img src="/mark.svg" />
          {report
            ? "Game review"
            : puzzle
              ? "Puzzles"
              : tab === "Play"
                ? "rooked"
                : tab}
        </button>
        {phone && setup && !coached && !report && !lab && (
          <button
            className="icon mobileFriends friendsJump"
            data-pending={invited}
            aria-label="Friends"
            title="Friends"
            onClick={() => show("Friends")}
          >
            <UsersRound />
          </button>
        )}
        <Icon title="Settings" onClick={() => show("Settings")}>
          <Settings />
        </Icon>
      </div>
      <div className="phoneNav" hidden={inGame} inert={!!modal || menu}>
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
            rooked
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
              title={
                playerInitial ? "Your progress" : "Sign in to save progress"
              }
              onClick={() => show("Your progress")}
            >
              {playerInitial ? (
                <span className="playerInitial">{playerInitial}</span>
              ) : (
                <UserRound />
              )}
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
          phone={phone}
          data={report}
          book={book}
          coords={coords}
          close={() => openReport(null)}
        />
      ) : lab ? (
        <Training session={lab} lesson={lesson} close={() => launch(null)} />
      ) : tab === "Courses" && !task ? (
        <Catalog
          launch={launch}
          libraryState={libraryState}
          {...{
            lesson,
            done,
            games,
            repertoire,
            saveLines,
            reset,
            today,
            due,
            inert: !!modal || menu,
          }}
          daily={() => {
            navigate("Puzzles");
            filter("All themes");
            dailyMode(true);
          }}
        />
      ) : (
        <main
          inert={!!modal || menu}
          className={
            setup
              ? "setup"
              : quiet
                ? "playing quiet"
                : active
                  ? "playing"
                  : coach
                    ? "study"
                    : "training"
          }
          key={tab + String(study)}
        >
          <section>
            {stripAbove && moveStrip}
            {(aboveBoard || (stripAbove && !quietIdle)) && portrait}
            {!coach && !(phone && puzzle) && player(flip ? "w" : "b")}
            <div className="frame plain">
              <Board
                badge={puzzle && solved ? <Badge label="Good" /> : null}
                plan={plan}
                key={tab + base + String(flip)}
                moves={wrong ? [...visible, wrong] : visible}
                game={wrong ? new Chess(wrong.after) : game}
                waiting={
                  active && !past && !outcome && turn !== side ? side : null
                }
                premove={premove}
                pre={pre}
                wrong={wrong?.to}
                hint={wrong ? "" : hint}
                {...{ flip, coords }}
                move={(m, candidate) => move(m, false, candidate)}
                enabled={enabled && !(puzzle && puzzleLoading)}
              />
              {evaluation}
            </div>
            {!coach && !(phone && puzzle) && player(flip ? "b" : "w")}
          </section>
          <aside key={tab + String(setup) + String(study)}>
            <div className="panel">
              {setup ? (
                <PlaySetup
                  {...{
                    invited,
                    coached,
                    show,
                    engine,
                    setEngine,
                    elo,
                    setElo,
                    color,
                    setColor,
                    setFlip,
                    setSide,
                    time,
                    setTime,
                    inc,
                    setInc,
                    begin,
                    reset,
                    studyMode,
                    loading,
                  }}
                />
              ) : !training ? (
                historyPanel
              ) : puzzle ? (
                <>
                  <PuzzlePanel
                    loading={puzzleLoading}
                    error={puzzleError}
                    planTools={phone ? <PlanTools plan={plan} /> : null}
                    {...{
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
                    }}
                  />
                  <Share game={game} task={task} />
                </>
              ) : task ? (
                <Lesson
                  {...{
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
                  }}
                />
              ) : null}
            </div>
            {!aboveBoard && !stripAbove && !quietIdle && portrait}
            {coach && base === initial && (
              <div className="panel">
                <h2>Opening explorer</h2>
                <input
                  placeholder="Search openings"
                  value={search}
                  onChange={(e) => query(e.target.value)}
                />
                <div className="list short">
                  {!explorer.length && (
                    <small>No matching opening lines.</small>
                  )}
                  {explorer.map(([p, [code, name], next]) => (
                    <button
                      key={p}
                      onClick={() => {
                        let g = new Chess();
                        let a = p.split(" ").map((m) => g.move(m).lan);
                        explore(a, true);
                      }}
                    >
                      <span>
                        {code} · {name}
                      </span>
                      <strong>{next}</strong>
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
            className={
              resultName && modal === resultName
                ? "panel finish " + resultName
                : "panel"
            }
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row">
              {modal !== resultName && <h2>{modal}</h2>}
              <Icon title="Close" onClick={() => show("")}>
                <X />
              </Icon>
            </div>
            {modal === "Opening" ? (
              <>
                <p>Choose a position to start your game.</p>
                <select
                  aria-label="Starting opening"
                  value={pickedOpening}
                  onChange={(e) => chooseOpening(e.target.value)}
                >
                  <option value="">Starting position</option>
                  {Object.entries(book)
                    .filter(([path]) => path.split(" ").length <= 8)
                    .map(([path, [code, title]]) => (
                      <option value={path} key={path}>
                        {code} · {title}
                      </option>
                    ))}
                </select>
                <b>{pickedOpening}</b>
                <button className="primary" onClick={() => show("")}>
                  Done
                </button>
              </>
            ) : modal === "Blunder check" ? (
              <>
                <p>Stockfish sees a stronger reply. Try another move?</p>
                <button
                  onClick={() => {
                    show("");
                    say("Look for checks and loose pieces.");
                  }}
                >
                  Reconsider
                </button>
                <button
                  onClick={() => {
                    show("");
                    if (!outcome && proposal) commit(proposal);
                  }}
                >
                  Play anyway
                </button>
              </>
            ) : modal === "Choose opponent" ? (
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
              <ResultCard
                data={current()}
                name={resultName}
                reason={resultReason}
                begin={begin}
                reset={reset}
                review={() => {
                  show("");
                  openReport(current());
                }}
              />
            ) : modal === "Clock running" ? (
              <p>Finish this timed game to review saved games.</p>
            ) : modal === "Saved games" ? (
              <SavedGames
                book={book}
                {...{
                  games,
                  listGames,
                  show,
                  openReport,
                  active,
                  id,
                  end,
                  review,
                  missed,
                  scheduleSet,
                  schedule,
                  report,
                }}
              />
            ) : modal === "Settings" ? (
              <>
                <Appearance
                  {...{ night, dark, palette, setPalette, setName }}
                />
                <div className="row">
                  <label>
                    Move sounds
                    <input
                      type="checkbox"
                      checked={sound}
                      onChange={() => {
                        if (!sound) unlock();
                        mute(!sound);
                      }}
                    />
                  </label>
                </div>
                <SoundPreview />
                <label>
                  Bot reply speed
                  <select
                    aria-label="Bot reply speed"
                    value={botPace}
                    onChange={(e) => setBotPace(e.target.value)}
                  >
                    <option>Natural</option>
                    <option>Quick</option>
                    <option>Instant</option>
                  </select>
                </label>
                <Storage />
                <label>
                  Check for blunders before moving
                  <input
                    type="checkbox"
                    checked={caution}
                    onChange={() => toggleCaution(!caution)}
                  />
                </label>
                <Preferences
                  {...{
                    setName,
                    choosePieces,
                    meter,
                    toggleMeter,
                    coords,
                    setCoords,
                    depth,
                    setDepth,
                    lines,
                    setLines,
                  }}
                />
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
                <Account friendsOnly={modal === "Friends"} />
                {modal !== "Friends" && (
                  <>
                    <Rating
                      label="Puzzle rating"
                      value={rating}
                      onChange={(v) => {
                        rate(v);
                        if (puzzle) nextPuzzle(theme, v);
                      }}
                    />
                    <p>
                      {done.length} of {courses.length} lessons complete
                    </p>
                    <p>{seen.length} puzzles solved</p>
                    <small>Training settings are saved on this browser.</small>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
authReady.then((session) => {
  playerInitial = session.user?.email?.charAt(0).toUpperCase();
  startProgress(session);
  connectFriends();
  resume = restore(route());
  createRoot(document.getElementById("root")).render(<App />);
});
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () =>
    navigator.serviceWorker
      .register("/sw.js")
      .catch(() => console.warn("Offline storage unavailable")),
  );
}
