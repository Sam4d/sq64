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
