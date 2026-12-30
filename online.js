import { Chess } from "chess.js";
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
  const g = new Chess();
  for (const m of moves) g.move(m);
  const played = g.move(move);
  if (played.lan !== move) throw Error();
  return {
    ...next,
    moves: [...moves, move],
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
