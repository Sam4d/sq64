import { Chess } from "chess.js";
import { playUci } from "./coordinates.js";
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
const names = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};

// Only describe facts visible in the position or the engine's actual reply.
// A piece under attack is not necessarily free to take.
export function idea(board, m) {
  if (m.san.endsWith("#")) return "Checkmate. No square, no block, no rescue.";
  if (m.isKingsideCastle() || m.isQueensideCastle())
    return "Your king tucks away and the rook joins in. Two jobs, one move.";
  if (m.promotion)
    return (
      "Your pawn becomes a " + names[m.promotion] + ". Quite the promotion."
    );
  if (m.isEnPassant())
    return "Your pawn takes theirs as it slips past. En passant!";
  const attacks = [];
  for (const type of "kqrbn") {
    for (const square of board.findPiece({ color: board.turn(), type })) {
      if (board.attackers(square, m.color).includes(m.to))
        attacks.push({ type, square });
    }
    if (attacks.length >= 2) break;
  }
  const target = ({ type, square }) => names[type] + " on " + square;
  if (attacks.length > 1)
    return (
      "Your " +
      names[m.piece] +
      " attacks the " +
      target(attacks[0]) +
      " and the " +
      target(attacks[1]) +
      ". A fork!"
    );
  if (m.san.endsWith("+"))
    return "Check. They have to deal with the king first.";
  if (m.captured)
    return "You take their " + names[m.captured] + " on " + m.to + ".";
  if (attacks.length)
    return (
      "Your " + names[m.piece] + " attacks their " + target(attacks[0]) + "."
    );
  if (
    "nb".includes(m.piece) &&
    m.from[1] === (m.color === "w" ? "1" : "8") &&
    m.from[1] !== m.to[1]
  )
    return (
      "You bring the " +
      names[m.piece] +
      " off the back rank. Finally, some fresh air."
    );
  if (m.piece === "p" && ["e4", "d4", "e5", "d5"].includes(m.to))
    return "Your pawn takes space in the center. Make them go around.";
  if (
    m.piece === "r" &&
    board
      .findPiece({ color: m.color, type: "r" })
      .some((s) => s !== m.to && board.attackers(s, m.color).includes(m.to))
  )
    return "The rooks protect each other. My favorite buddy system.";
  return "";
}
export function explanation(game, lan) {
  const board = new Chess(game.fen()),
    m = playUci(board, lan);
  const action = m.san.startsWith("O-O")
    ? "Castle " + (m.to[0] === "g" ? "kingside" : "queenside")
    : "Move your " + names[m.piece] + " from " + m.from + " to " + m.to;
  return (
    m.san +
    " · " +
    action +
    ". " +
    (idea(board, m) || "Now look for their strongest reply.")
  );
}

const comments = new WeakMap();
export function comment(row, move, i, own = true) {
  if (!row?.label) return "";
  if (!own)
    return (
      (row.loss > 0.075 ? "They slipped. Did you spot it? " : "") + row.note
    );
  const old = comments.get(row);
  if (old?.move === move) return old.text;
  const list = lines[row.label] ?? ["Let’s take a closer look."];
  const quip =
    list[
      (variation + i + move.to.charCodeAt(0) + Number(move.to[1])) % list.length
    ];
  const text = describe(row, move, quip);
  comments.set(row, { move, text });
  return text;
}
function describe(row, move, quip) {
  if (row.loss > 0.075 && row.best && row.bestSan) {
    const board = new Chess(move.before);
    const better = playUci(board, row.best);
    const tryThis = better.san.startsWith("O-O")
      ? "Castle " + (better.to[0] === "g" ? "kingside" : "queenside")
      : "Try " +
        names[better.piece] +
        " " +
        better.from +
        "–" +
        better.to +
        (better.promotion ? "=" + better.promotion.toUpperCase() : "");
    if (better.san.endsWith("#"))
      return tryThis + " for mate. The king was begging for a nap.";
    if (row.reply) {
      const reply = playUci(new Chess(move.after), row.reply);
      if (reply.san.endsWith("#"))
        return (
          "They can mate with " +
          reply.san +
          ". " +
          tryThis +
          ". Nine lives, remember?"
        );
      if (reply.captured && reply.captured !== "p")
        return (
          reply.san +
          " takes your " +
          names[reply.captured] +
          ". " +
          tryThis +
          ". We need that one."
        );
    }
    const why = idea(board, better);
    return tryThis + ". " + (why || quip);
  }
  if (row.label === "Book") return row.note + " " + quip;
  if (row.label === "Forced" || row.label === "Brilliant")
    return quip + " " + row.note.split(". ")[0].replace(/\.$/, "") + ".";
  const detail = idea(new Chess(move.after), move);
  if (detail) return detail.length > 52 ? detail : detail + " " + quip;
  return quip + " " + row.note;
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
    "Look at the rook on {s}. Straight lines, crooked intentions.",
    "That rook has been paying rent. Put it to work.",
  ],
  n: [
    "The knight on {s} has places to be.",
    "See that knight on {s}? Time for an L-shaped ambush.",
    "Try the knight on {s}. The horse has a plan.",
  ],
  b: [
    "Follow your bishop’s diagonal. I smell trouble.",
    "Bishop on {s}. Check both diagonals before you pounce.",
    "Your bishop sees something. Squint with me.",
  ],
  p: [
    "Pawn on {s}. Tiny, cheap, deeply annoying.",
    "Give that little pawn a chance.",
    "Try a pawn. Tiny legs, big plans.",
  ],
  q: [
    "Queen on {s}. Let her be dramatic for a reason.",
    "Your queen wants the spotlight. Obviously.",
    "Time for your queen to make an entrance.",
  ],
  k: [
    "Look at your king on {s}. Royalty can help too.",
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

// Change the starting line between sessions without shuffling on clock ticks.
const variation = Math.floor(Math.random() * 7919);
const coaching = [
  "Before you move, ask what they’d take if you skipped a turn. I call this the nap test.",
  "Find your least useful piece. Give it a job. I’m exempt, obviously.",
  "Check the square you want to land on. Who’s guarding it? I refuse to pay another ransom.",
  "If two of your pieces line up, look for a sneaky bishop. I know a hallway ambush when I see one.",
  "Count attackers, then defenders. Yes, this is the math part. I’ll wait.",
  "A check is only useful if you like what happens next. I learned that from the vacuum.",
  "Before a trade, picture the last capture. Who gets the last bite?",
  "Look behind the piece you want to move. Was it guarding something expensive?",
  "Find all their checks first. Paranoia is just good chess in a tiny hat.",
  "Pick two moves. Give each one the meanest reply you can find. Be me for a minute.",
  "If their king has one escape square, see who can cover it. I’ll guard the snacks.",
  "Look for loose pieces on both sides. Free stuff is my second favorite food.",
  "A pawn can’t walk back. Think twice before redecorating your king’s house.",
  "Look for a knight jump that attacks two things. One paw, two problems.",
  "Don’t chase the queen just because she’s famous. Improve a piece while you do it.",
  "Ask what their last move stopped guarding. A door just opened somewhere.",
  "Would you still like that square after their next move? Try seeing it from their chair.",
  "If you’re winning, check for stalemate. No legal moves and no check means we split the tuna.",
];
export const tipAt = (i) => coaching[(i + variation) % coaching.length];
export function nudge(game, i) {
  if (game.inCheck())
    return [
      "King in check! Block it, take the attacker, or move the king.",
      "Royal emergency. Find a safe square or stop the check.",
      "Your king is yelling. Deal with the check before shopping for pawns.",
    ][i % 3];
  if (i % 3 === 0) return tipAt(i);
  return [
    "Look for a check, then a capture. Only then may we get fancy.",
    "Imagine their best reply. Yes, let’s give them credit this once.",
    "What’s their last move threatening? I’ve seen quieter ambushes at bath time.",
    "Which piece needs help? Look for one with nobody guarding it.",
    "Can you make two threats at once? Make them choose their headache.",
    "Look for a move that forces a reply. I love limiting other people’s options.",
  ][(i + variation) % 6];
}
export function lessonStep(task, cursor, game, names) {
  if (!task?.note || !task?.line?.[cursor] || cursor === 0 || task.rep)
    return task?.note;
  if (cursor % 2)
    return [
      "Good. Let’s see what they do about that.",
      "Your turn to sweat, opponent.",
      "Nice. Let’s see their answer.",
      "Now watch their reply.",
      "Aha. Here comes the counter.",
    ][(variation + cursor + task.i) % 5];
  const a = game
    .moves({ verbose: true })
    .find((m) => m.lan === task.line[cursor]);
  if (!a) return task.note;
  const who = names[a.piece];
  if (a.san.endsWith("#"))
    return (
      "Finish it! Find a check with your " + who + " that leaves no escape."
    );
  if (a.isKingsideCastle() || a.isQueensideCastle())
    return "Time to tuck the king away. Castle and let the rook stretch its legs.";
  if (a.promotion)
    return "Your pawn is one step from a promotion. Pick the piece that keeps the win.";
  if (game.inCheck())
    return "Check! Can your " + who + " get the king out of trouble?";
  if (a.san.endsWith("+"))
    return "Keep them busy. Can your " + who + " give check?";
  if (a.captured)
    return (
      "Their " + names[a.captured] + " is on the menu. Which piece can take it?"
    );
  if (a.piece === "p")
    return (
      "Look at the " + a.from[0] + "-pawn. What changes if it steps forward?"
    );
  return (
    "Your " +
    who +
    " on " +
    a.from +
    " has a job. " +
    task.note.split(". ").at(-1)
  );
}
clues.r.push(
  "Try your rook. Straight lines, no scenic detours.",
  "That rook on {s} needs a little exercise.",
  "Look down the rook’s row and column. Who’s in the way?",
);
clues.b.push(
  "Your bishop on {s} has a very good angle on this.",
  "Try your bishop. Follow its color across the board.",
  "That bishop is staring down a diagonal. Follow the stare.",
);
clues.n.push(
  "The knight on {s} can hop right over the drama.",
  "Look at the knight on {s}. Two steps, then one sideways.",
  "Try the knight on {s}. My favorite little troublemaker.",
);
clues.k.push(
  "Your king on {s} can do this himself.",
  "Try your king. One careful step at a time.",
  "Your king needs to move. Check which squares are safe first.",
);
clues.q.push(
  "Check the queen’s options from {s}. Drama is her specialty.",
  "Try your queen. She can go straight or diagonally.",
  "Your queen has range. Give her a reason to use it.",
);
clues.p.push(
  "Check the pawn on {s}. Small, cheap, suspiciously useful.",
  "Try your pawn. Straight to move, diagonally to take.",
  "The pawn on {s} has a plan. Hear it out.",
);
oops.push(
  "That move has been returned to sender.",
  "Nice square. Shame about the chess.",
  "I’m scratching that one off the list.",
  "That was the rehearsal. Let’s do the good version.",
  "My ears went flat. Try again.",
  "I see the vision. The board disagrees.",
  "I’ll look away while you fix that.",
);
cheers.push(
  "I’m purring. Tell nobody.",
  "That was so clean I’m checking your sleeves.",
  "I take back one of the things I thought about you.",
  "You saw the whole trick. I barely had time to judge.",
  "That’s a keeper. I’m stealing it for my next game.",
  "My favorite student. Please don’t make me regret typing that.",
  "Another one down. Leave some glory for the cat.",
);
lines.Blunder.push(
  "Did we keep the receipt?",
  "The other side would like to send you flowers.",
  "I need both paws to cover my eyes.",
  "I’ve seen safer moves from a glass on a table edge.",
);
lines.Miss.push(
  "The fish was right there.",
  "We walked past the treasure to pick up a button.",
  "Next time, check the forcing moves first.",
);
lines.Inaccuracy.push(
  "Half a whisker off. Look again.",
  "One small leak. Let’s plug it.",
  "Close. Now give them fewer choices.",
);
lines.Good.push(
  "Nice. They have to think now.",
  "I can live with that. So can the rook, hopefully.",
  "Keep that up and I’ll run out of material.",
);
lines.Best.push(
  "Oh, you came to play.",
  "Exactly. My ears just perked up.",
  "That’s the one. Take a victory lap around the chair.",
);
lines.Brilliant.push(
  "Frame it. Hang it above my food bowl.",
  "You offered a piece and collected applause.",
  "You calculated that? I almost dropped my tuna.",
);
lines.Book.push(
  "Theory. My second favorite bedtime story.",
  "Right out of the book. No pawprints on this page yet.",
);
lines.Forced.push(
  "The only exit. I checked the windows.",
  "A very exclusive list of options.",
);
lines.Excellent.push(
  "I’d give that a nine out of nine lives.",
  "So close to perfect I have to squint.",
);
lines.Great.push(
  "Threaded the needle. Please return my yarn.",
  "That move just saved us a very long conversation.",
);
