const lines = {
  Brilliant: [
    "You just sacrificed material. On purpose, apparently.",
    "I was halfway through a roast. You found the tactic.",
    "Fine. That one goes on the fridge.",
  ],
  Great: [
    "One good answer and you found it. Suspicious.",
    "What a save. My tail was already puffed up.",
  ],
  Best: [
    "Stockfish agrees. I’ll let you have this one.",
    "You saw it before I could point. Rude.",
    "I blinked and you found the best move.",
  ],
  Excellent: [
    "One whisker from perfect.",
    "That works. I’ll save the lecture.",
  ],
  Good: [
    "Good. My standards remain inconveniently high.",
    "Solid. Now make it awkward for them.",
  ],
  Book: [
    "Look at you, reading.",
    "Theory today, chaos tomorrow.",
    "Somebody did the homework.",
  ],
  Forced: [
    "One legal move. Incredible restraint.",
    "You picked the entire menu.",
  ],
  Inaccuracy: [
    "A little scratch on the furniture.",
    "We can tidy that up. Put the broom down.",
  ],
  Mistake: [
    "Bold. I was hoping for careful.",
    "That square looked safer from the sofa.",
    "You’re making their job very easy.",
  ],
  Miss: [
    "That chance just walked out through the cat flap.",
    "I saw it. The houseplant saw it. Let’s rewind.",
  ],
  Blunder: [
    "I need a moment alone with the board.",
    "Interesting. Which side are we playing?",
    "I’ve knocked things off tables with more planning.",
  ],
};
export function comment(row, move, i, own = true) {
  if (!row?.label) return "";
  const list = lines[row.label];
  const quip = own
    ? list[(i + move.to.charCodeAt(0) + Number(move.to[1])) % list.length]
    : row.loss > 0.075
      ? "They slipped. Did you spot it?"
      : "";
  return [quip, row.note].filter(Boolean).join(" ");
}
export function verdict(outcome, side) {
  if (outcome === "Draw") return "Draw";
  if (!outcome.includes(" wins")) return "";
  return outcome.startsWith(side === "w" ? "White" : "Black")
    ? "Victory"
    : "Defeat";
}
export const finalWords = {
  Victory: "You won. I’ll take 90% of the credit and one sunny windowsill.",
  Defeat: "I’ve got nine lives. Your king had one. Let’s find where it went.",
  Draw: "Half a point each. I still refuse to share my chair.",
};
export const clues = {
  r: [
    "See what you can do with your rook!",
    "That rook has been paying rent. Put it to work.",
  ],
  n: [
    "The knight on {s} has places to be.",
    "Try the knight on {s}. The horse has a plan.",
  ],
  b: [
    "Follow your bishop’s diagonal. I smell trouble.",
    "Your bishop sees something. Squint with me.",
  ],
  p: ["Give that little pawn a chance.", "Try a pawn. Tiny legs, big plans."],
  q: [
    "Your queen wants the spotlight. Obviously.",
    "Time for your queen to make an entrance.",
  ],
  k: [
    "Try moving your king. Yes, he can walk.",
    "Your king has a job today. Shocking.",
  ],
};
export function clue(piece, square) {
  const pool = clues[piece];
  return pool[Math.floor(Math.random() * pool.length)].replace("{s}", square);
}
export const oops = [
  "Cute idea. The board has filed an objection.",
  "Plot twist. That wasn’t it.",
  "I’m putting that move back where I found it.",
  "My whiskers vote for a second try.",
  "A very creative way to keep this puzzle going.",
];
export const cheers = [
  "You found it. There goes my perfectly good lecture.",
  "Clean. I’ll pretend I taught you that.",
  "I had a whole speech ready. Show-off.",
  "You earned a slow blink. That’s high praise.",
  "Fine, you get the good chair today.",
];
lines.Best.push(
  "I’ll put the red pen away. Briefly.",
  "Even my evil twin likes that one.",
);
lines.Great.push(
  "The only door out, and you found the handle.",
  "Nice catch. Was that instinct or did you borrow my glasses?",
);
lines.Mistake.push(
  "We’re getting generous. Check what they can take.",
  "Let’s put a tiny fence around that square.",
);
lines.Blunder.push(
  "That’s a gift. Did they at least send a thank-you note?",
  "I leave you alone for one move…",
);
lines.Good.push(
  "No drama. Almost suspicious.",
  "A tidy move. My desk could learn from you.",
);
lines.Excellent.push(
  "One paw away from perfect.",
  "I’d play that. Don’t let it go to your head.",
);
lines.Book.push(
  "Still on the map. Who gave you directions?",
  "The opening books approve. I sat on them to check.",
);
