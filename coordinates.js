// Stored games and engine variations already use UCI coordinates. Keep the
// notation parser for human-entered SAN, PGN and the opening book.
const uci = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
export function playUci(game, move) {
  if (typeof move !== "string" || !uci.test(move))
    throw Error("Invalid coordinates");
  const result = game.move({
    from: move.slice(0, 2),
    to: move.slice(2, 4),
    promotion: move[4],
  });
  // chess.js ignores redundant promotion fields on ordinary moves.
  if (result.lan !== move) {
    game.undo();
    throw Error("Invalid promotion");
  }
  return result;
}
