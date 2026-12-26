import { Chess } from "chess.js";
export function weakness(games) {
  let count = 0,
    hanging = 0,
    forks = 0,
    low = 0;
  for (const g of games) {
    const board = new Chess(g.base);
    for (const [i, row] of (g.rows || []).entries()) {
      if (!row?.lan) break;
      board.move(row.lan);
      if (row.color !== g.side) continue;
      count++;
      if (g.timed?.includes(i)) low++;
      if (row.loss <= 0.075) continue;
      const loose = board
        .board()
        .flat()
        .some(
          (p) =>
            p &&
            p.color === g.side &&
            "nbrq".includes(p.type) &&
            board.isAttacked(p.square, board.turn()) &&
            !board.isAttacked(p.square, g.side),
        );
      if (loose) hanging++;
      const reply = row.reply || g.moves[i + 1];
      if (!reply) continue;
      const move = board.move(reply);
      const targets = board
        .board()
        .flat()
        .filter(
          (p) =>
            p &&
            p.color === g.side &&
            p.type !== "p" &&
            board.attackers(p.square, move.color).includes(move.to),
        );
      if (targets.length >= 2) forks++;
      board.undo();
    }
  }
  return {
    count,
    rows: [
      [
        "Hanging pieces",
        hanging,
        "Mistakes leaving a piece attacked and unguarded.",
      ],
      ["Forks allowed", forks, "One reply attacks two or more pieces."],
      [
        "Time trouble",
        low,
        "Moves with less than 10% left, capped at 30 seconds.",
      ],
    ],
  };
}
