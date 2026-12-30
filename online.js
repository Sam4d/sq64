import { playUci } from "./coordinates.js";
import { Chess } from "chess.js";
// A warm server instance can continue a position, including its repetition
// history. The database revision is still the authority. Check the full move
// sequence, even after a failed update or two simultaneous requests.
const positions = new Map();
function takePosition(id, moves) {
  const previous = positions.get(id);
  positions.delete(id);
  if (
    previous &&
    previous.line.length === moves.length &&
    moves.every((move, i) => move === previous.line[i])
  )
    return previous.game;
  const game = new Chess();
  for (const move of moves) playUci(game, move);
  return game;
}

export function changeMatch(match, id, action, move) {
  const { sender, recipient, state, moves, draw_by, revision } = match;
  if (id !== sender && id !== recipient) throw Error();
  const next = { revision: revision + 1 };
  if (state === "invited" && id === sender && action === "cancel")
    return { ...next, state: "declined" };
  if (
    state === "invited" &&
    id === recipient &&
    ["accept", "decline"].includes(action)
  )
    return { ...next, state: action === "accept" ? "playing" : "declined" };
  if (state !== "playing") throw Error();
  const white = id === sender;
  if (action === "resign")
    return {
      ...next,
      state: white ? "Black wins by resignation" : "White wins by resignation",
    };
  if (action === "offer")
    return {
      ...next,
      ...(draw_by && draw_by !== id ? { state: "Draw" } : { draw_by: id }),
    };
  if (
    action !== "move" ||
    (moves.length % 2 === 0) !== white ||
    typeof move !== "string"
  )
    throw Error();
  const g = takePosition(match.id, moves);
  playUci(g, move);
  const line = [...moves, move];
  if (match.id && line.length <= 512) {
    if (positions.size >= 32) positions.delete(positions.keys().next().value);
    positions.set(match.id, { line: line.slice(), game: g });
  }
  return {
    ...next,
    moves: line,
    draw_by: null,
    state: g.isCheckmate()
      ? (white ? "White" : "Black") + " wins by checkmate"
      : g.isDraw()
        ? "Draw"
        : "playing",
  };
}

export function matchArchive(room, side, opponent) {
  const playedAt = Date.parse(room.created_at);
  return {
    id: playedAt,
    playedAt,
    base: new Chess().fen(),
    moves: room.moves,
    side,
    opponent,
    stored: true,
    tab: "Friends",
    outcome: room.state,
    rows: [],
  };
}
