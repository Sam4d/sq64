export const catStyle = (elo) =>
  ["Attacking", "Defensive", "Positional", "Tactical"][
    Math.round((elo - 200) / 50) % 4
  ];
export function preferences(game, elo, legal = game.moves({ verbose: true })) {
  const style = catStyle(elo),
    map = {};
  for (const m of legal) {
    const check = /[+#]/.test(m.san),
      castle = m.san.startsWith("O-O"),
      central = /[cdef][3456]/.test(m.to);
    const safe =
      style === "Defensive" &&
      game.isAttacked(m.from, game.turn() === "w" ? "b" : "w") &&
      !game.isAttacked(m.to, game.turn() === "w" ? "b" : "w");
    map[m.lan] =
      style === "Attacking"
        ? check
          ? 1.1
          : m.captured
            ? 0.45
            : 0
        : style === "Defensive"
          ? castle
            ? 1.4
            : safe
              ? 0.9
              : 0
          : style === "Tactical"
            ? m.captured
              ? 0.95
              : check
                ? 0.7
                : 0
            : central
              ? 0.65
              : castle
                ? 0.5
                : 0;
  }
  return map;
}
