import { Chess } from "chess.js";
function loose(board, side) {
  return board
    .board()
    .flat()
    .filter(
      (p) =>
        p?.color === side &&
        "nbrq".includes(p.type) &&
        board.isAttacked(p.square, side === "w" ? "b" : "w") &&
        !board.isAttacked(p.square, side),
    )
    .map((p) => p.square);
}
function fork(board, reply, side) {
  if (!reply) return false;
  try {
    const m = board.move(reply);
    const hits = board
      .board()
      .flat()
      .filter(
        (p) =>
          p?.color === side &&
          p.type !== "p" &&
          board.attackers(p.square, m.color).includes(m.to),
      );
    board.undo();
    return hits.length >= 2;
  } catch {
    return false;
  }
}
export function weakness(games) {
  const events = [[], [], []],
    series = [];
  let count = 0;
  for (const g of [...games].sort(
    (a, b) => (a.playedAt ?? a.id) - (b.playedAt ?? b.id),
  )) {
    if (!g.rows?.length) continue;
    const board = new Chess(g.base),
      mine = [],
      start = events.map((a) => a.length);
    for (const [i, row] of g.rows.entries()) {
      if (!row?.lan) break;
      const m = board.move(row.lan);
      if (row.color !== g.side) continue;
      count++;
      mine.push(row.accuracy);
      const item = {
        base: m.before,
        move: row.best,
        name: g.opponent,
        index: i,
      };
      if (g.timed?.includes(i) && !g.timed.includes(i - 2))
        events[2].push(item);
      if (row.loss <= 0.075 || !row.best) continue;
      const before = new Chess(m.before),
        old = loose(before, g.side),
        better = new Chess(m.before);
      better.move(row.best);
      const safe = loose(better, g.side);
      if (
        loose(board, g.side).some(
          (s) => !old.includes(s === m.to ? m.from : s) && !safe.includes(s),
        )
      )
        events[0].push(item);
      const reply = row.reply || g.moves[i + 1];
      const parts = m.before.split(" ");
      parts[1] = board.turn();
      parts[3] = "-";
      if (
        fork(board, reply, g.side) &&
        !fork(new Chess(parts.join(" ")), reply, g.side) &&
        !fork(better, reply, g.side)
      )
        events[1].push(item);
    }
    if (mine.length)
      series.push([
        Math.round(mine.reduce((a, b) => a + b, 0) / mine.length),
        ...events.map((a, i) => a.length - start[i]),
      ]);
  }
  return {
    count,
    events,
    series,
    rows: [
      [
        "Hanging pieces",
        events[0].length,
        "Newly exposed pieces after a mistake.",
      ],
      [
        "Forks allowed",
        events[1].length,
        "New double attacks your move allowed.",
      ],
      [
        "Time trouble",
        events[2].length,
        "Times you crossed into your final 10%, capped at 30 seconds.",
      ],
    ],
  };
}
