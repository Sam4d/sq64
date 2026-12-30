import React, { useEffect, useState } from "react";
import { Chess } from "chess.js";
import { catStyle } from "./styles";
import { Opponent, names } from "./Opponent";
import {
  Lightbulb,
  Undo2,
  ShieldAlert,
  MoveUpRight,
  MessageCircle,
  Volume2,
  GraduationCap,
} from "lucide-react";

export const standard = {
  hints: true,
  undo: true,
  threats: false,
  suggestions: false,
  feedback: false,
  voice: false,
  chat: false,
};
const presets = {
  Challenge: { ...standard, hints: false, undo: false },
  Friendly: standard,
  Guided: { ...standard, feedback: true, threats: true, suggestions: true },
};
const fields = [
  ["hints", "Hints", "Ask for a piece, then the full move.", Lightbulb],
  ["undo", "Takebacks", "Try another move in untimed games.", Undo2],
  [
    "threats",
    "Threat arrows",
    "Red shows up to three possible captures.",
    ShieldAlert,
  ],
  [
    "suggestions",
    "Suggestion arrows",
    "Green shows a Stockfish move.",
    MoveUpRight,
  ],
  [
    "feedback",
    "Move feedback",
    "Grade each of your moves as you play.",
    GraduationCap,
  ],
  ["chat", "Bot chat", "Your opponent reacts after moving.", MessageCircle],
  ["voice", "Coach audio", "Read feedback and hints aloud.", Volume2],
];
export function Assistance({ value, update }) {
  return (
    <div className="assistance">
      <div className="styleModes">
        {Object.entries(presets).map(([name, p]) => (
          <button
            key={name}
            aria-pressed={fields.every(([k]) => value[k] === p[k])}
            onClick={() => update({ ...p, teacher: value.teacher })}
          >
            {name}
          </button>
        ))}
      </div>
      <label>
        Coach
        <select
          aria-label="Coach personality"
          value={value.teacher || "Saher"}
          onChange={(e) =>
            update({ ...value, teacher: e.target.value, feedback: true })
          }
        >
          {Object.entries(teachers).map(([name, profile]) => (
            <option key={name} value={name}>
              {name} · {profile.style}
            </option>
          ))}
        </select>
      </label>
      {fields.map(([key, label, detail, Icon]) => (
        <label key={key}>
          <Icon size={19} />
          <span>
            {label}
            <small>
              {key === "voice" && !("speechSynthesis" in window)
                ? "Unavailable on this browser."
                : detail}
            </small>
          </span>
          <input
            aria-label={label}
            type="checkbox"
            disabled={key === "voice" && !("speechSynthesis" in window)}
            checked={!!value[key]}
            onChange={(e) =>
              update({
                ...value,
                [key]: e.target.checked,
                ...(key === "voice" && e.target.checked
                  ? { feedback: true }
                  : {}),
              })
            }
          />
        </label>
      ))}
    </div>
  );
}

// Consider actual legal captures on a hypothetical pass, excluding pinned
// pieces. A check demands an immediate response instead.
export function danger(fen) {
  const g = new Chess(fen),
    side = g.turn(),
    king = g.findPiece({ type: "k", color: side })[0];
  if (g.inCheck())
    return g
      .attackers(king, side === "w" ? "b" : "w")
      .map((from) => from + king);
  const fields = fen.split(" ");
  fields[1] = side === "w" ? "b" : "w";
  fields[3] = "-";
  const threats = new Chess(fields.join(" "));
  const seen = new Set();
  return threats
    .moves({ verbose: true })
    .filter((m) => m.captured)
    .sort((a, b) => "pnbrq".indexOf(b.captured) - "pnbrq".indexOf(a.captured))
    .filter((m) => !seen.has(m.to) && seen.add(m.to))
    .slice(0, 3)
    .map((m) => m.from + m.to);
}
export function useDanger(game, enabled) {
  const [result, set] = useState(null);
  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(
      () => set({ game, moves: danger(game.fen()) }),
      120,
    );
    return () => clearTimeout(timer);
  }, [game, enabled]);
  return enabled && result?.game === game ? result.moves : null;
}
export function useSpeech(message) {
  useEffect(() => {
    if (!message || !window.speechSynthesis || !window.SpeechSynthesisUtterance)
      return;
    const audio = window.speechSynthesis;
    const timer = setTimeout(() => {
      if (document.hidden) return;
      const line = new SpeechSynthesisUtterance(message);
      line.lang = "en-US";
      line.rate = 1;
      audio.speak(line);
    }, 180);
    return () => {
      clearTimeout(timer);
      audio.cancel();
    };
  }, [message]);
}
const quips = {
  Attacking: [
    "Let’s see how well that king sleeps.",
    "You left a door open. I live here now.",
    "I was told there’d be fireworks.",
  ],
  Defensive: [
    "You’ll need a longer ladder.",
    "My king likes the quiet life.",
    "Go on. Find a crack in that wall.",
  ],
  Positional: [
    "All this space and nowhere for you to sit.",
    "The center looked comfy.",
    "One more good square for me.",
  ],
  Tactical: [
    "Count my threats. I’ll wait.",
    "Your move. Mind the fork.",
    "I hid something in that move.",
  ],
};
export function botLine(elo, m, index) {
  if (m.san.endsWith("+")) return "Knock knock. Is your king home?";
  if (m.captured) return "I’m keeping that. Finders, keepers.";
  if (m.san.startsWith("O-O")) return "I’ve moved. Please forward my mail.";
  return quips[catStyle(elo)][(Math.floor(index / 2) + elo / 50) % 3];
}
export function Roster({ elo, choose }) {
  const [query, search] = useState(""),
    [style, filter] = useState("All styles");
  const matches = names
    .map((name, i) => ({ name, target: 200 + i * 50 }))
    .filter(
      ({ name, target }) =>
        (style === "All styles" || style === catStyle(target)) &&
        (name + " " + target)
          .toLowerCase()
          .includes(query.toLowerCase().trim()),
    );
  return (
    <>
      <div className="botSearch">
        <input
          placeholder="Name or rating"
          aria-label="Find opponent"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Filter playing style"
          value={style}
          onChange={(e) => filter(e.target.value)}
        >
          {["All styles", ...Object.keys(quips)].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="roster" key={query + style}>
        {matches.map(({ name, target }) => (
          <button
            key={target}
            className={target === elo ? "picked" : ""}
            aria-pressed={target === elo}
            ref={(el) => {
              if (el && !query && style === "All styles" && target === elo)
                el.scrollIntoView({ block: "nearest" });
            }}
            onClick={() => choose(target)}
          >
            <Opponent elo={target} />
            <b>{name}</b>
            <small>
              {target} Elo · {catStyle(target)}
            </small>
          </button>
        ))}
      </div>
      {!matches.length && (
        <p>No matching cats. Try a different rating or style.</p>
      )}
    </>
  );
}

export function OpeningPicker({ book, selected, apply }) {
  const [line, setLine] = useState(selected.includes("/") ? "" : selected);
  const [fen, edit] = useState(selected.includes("/") ? selected : "");
  const [error, setError] = useState("");
  const entries = React.useMemo(
    () => Object.entries(book).filter(([path]) => path.split(" ").length <= 8),
    [book],
  );
  function accept() {
    try {
      const g = new Chess(fen.trim() || undefined);
      if (!fen.trim() && line) for (const san of line.split(" ")) g.move(san);
      const king = g.findPiece({
        type: "k",
        color: g.turn() === "w" ? "b" : "w",
      })[0];
      if (!king || g.isAttacked(king, g.turn()) || g.isGameOver())
        throw Error();
      apply(fen.trim() ? g.fen() : line, g.fen());
    } catch {
      setError(
        "Check the FEN. Both kings must be present and the game must still be playable.",
      );
    }
  }
  return (
    <>
      <p>Choose an opening or paste a position to play against a bot.</p>
      <select
        aria-label="Starting opening"
        value={line}
        onChange={(e) => {
          setLine(e.target.value);
          edit("");
          setError("");
        }}
      >
        <option value="">Starting position</option>
        {entries.map(([path, [code, title]]) => (
          <option key={path} value={path}>
            {code} · {title}
          </option>
        ))}
      </select>
      {line && <b>{line}</b>}
      <textarea
        rows="3"
        aria-label="Custom FEN"
        placeholder="Paste FEN"
        value={fen}
        onChange={(e) => {
          edit(e.target.value);
          setLine("");
          setError("");
        }}
      />
      {error && <small role="alert">{error}</small>}
      <button className="primary" onClick={accept}>
        Done
      </button>
    </>
  );
}

export const teachers = {
  Saher: {
    style: "Sassy",
    intro: "I’ll grade every move. Yes, even the ones you call “creative.”",
  },
  Meowzart: {
    style: "Encouraging",
    avatar: 600,
    intro: "Let’s play one move at a time. I’ll help you find a pattern.",
    tips: [
      "Count the pieces protecting the square you want.",
      "Try moving a knight or bishop that hasn’t played yet.",
      "Look for a safe place for your king before opening the center.",
    ],
  },
  "Professor Claw": {
    style: "Questions",
    avatar: 1850,
    intro: "Before you move, what would you play for the other side?",
    tips: [
      "Which of their pieces has two jobs?",
      "If the queens came off, whose king could reach the center first?",
      "If you could move twice, what would you threaten?",
    ],
  },
};
export function chooseWords(name, row, move) {
  if (!row || !move) return "";
  if (move.san.endsWith("#")) return "Checkmate. Their king has no way out.";
  if (name === "Professor Claw") {
    if (row.loss > 0.075)
      return (
        "What changes if you play " +
        row.bestSan +
        " instead of " +
        move.san +
        "? Check their strongest reply."
      );
    if (move.san.endsWith("+"))
      return "Can they block, move the king or take the checking piece?";
    if (move.captured)
      return (
        "Who can recapture on " + move.to + "? Count attackers and defenders."
      );
    return (
      "What does " +
      move.san +
      " change on " +
      move.to +
      "? Find the next threat for both sides."
    );
  }
  if (row.loss > 0.075)
    return (
      "Let’s try " +
      row.bestSan +
      " next time. " +
      row.note.split(". ").slice(1).join(". ")
    );
  if (row.label === "Forced")
    return "That was the only move. You found your way out.";
  return "Nice work. " + row.note;
}
