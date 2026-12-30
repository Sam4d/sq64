import React from "react";
import { pieceUrl, PieceSet } from "./pieces";
import { pieceName } from "./Board";

const points = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// Captures come from the visible line. Count the actual position for
// promotions, handicap games and games started from an opening.
export function materialAt(game, moves) {
  const taken = { w: {}, b: {} };
  for (const { color, captured } of moves) {
    if (captured) taken[color][captured] = (taken[color][captured] || 0) + 1;
  }
  let balance = 0;
  for (const p of game.board().flat()) {
    if (p) balance += (p.color === "w" ? 1 : -1) * points[p.type];
  }
  return {
    w: { taken: taken.w, lead: Math.max(0, balance) },
    b: { taken: taken.b, lead: Math.max(0, -balance) },
  };
}

export function Material({ taken, lead, color }) {
  const set = React.useContext(PieceSet);
  const types = Object.keys(points).filter((type) => taken[type]);
  if (!types.length && lead <= 0) return null;
  const summary = types.map(
    (type) =>
      taken[type] + " " + pieceName[type] + (taken[type] > 1 ? "s" : ""),
  );
  const label = [
    types.length && "Captured " + summary.join(", "),
    lead > 0 && "Material +" + lead,
  ]
    .filter(Boolean)
    .join(". ");
  return (
    <span className="material" title={label} role="img" aria-label={label}>
      {types.map((type) => (
        <span key={type} className="taken">
          <img alt="" src={pieceUrl(set, color === "w" ? "b" : "w", type)} />
          {taken[type] > 1 && taken[type]}
        </span>
      ))}
      {lead > 0 && <strong key={lead}>+{lead}</strong>}
    </span>
  );
}
