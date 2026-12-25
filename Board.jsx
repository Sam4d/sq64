import React, { useState, useRef } from "react";
import { Chess } from "chess.js";
const letters = "abcdefgh";
export const pieceName = {
  r: "rook",
  b: "bishop",
  k: "king",
  p: "pawn",
  q: "queen",
  n: "knight",
};
export default function Board({ game, flip, move, hint, enabled, coords }) {
  const [selected, select] = useState(null),
    [drag, setDrag] = useState(null),
    [promo, promote] = useState(null);
  const start = useRef(null);
  const history = game.history({ verbose: true }),
    last = history.at(-1);
  const keys = {};
  for (let p of new Chess(history[0]?.before || game.fen())
    .board()
    .flat()
    .filter(Boolean))
    keys[p.square] = p.square + p.color + p.type;
  for (let m of history) {
    keys[m.to] = keys[m.from];
    delete keys[m.from];
    if (m.isKingsideCastle()) keys["f" + m.to[1]] = keys["h" + m.to[1]];
    if (m.isQueensideCastle()) keys["d" + m.to[1]] = keys["a" + m.to[1]];
  }
  const squares = Array.from(
    { length: 64 },
    (_, i) => letters[i % 8] + (8 - (i >> 3)),
  );
  if (flip) squares.reverse();
  const legal =
    enabled && selected ? game.moves({ square: selected, verbose: true }) : [];
  function play(to) {
    if (legal.some((m) => m.to === to && m.promotion)) promote([selected, to]);
    else move(selected + to);
    select(null);
  }
  function choose(s, e) {
    if (!enabled || promo) return;
    if (legal.some((m) => m.to === s)) {
      play(s);
      return;
    }
    if (game.get(s)?.color !== game.turn()) {
      select(null);
      return;
    }
    if (e) {
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current = { s, x: e.clientX, y: e.clientY, toggle: s === selected };
    }
    select(!e && selected === s ? null : s);
  }
  function locate(e) {
    let r = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - r.x) * 8) / r.width,
      y: ((e.clientY - r.y) * 8) / r.height,
    };
  }
  return (
    <div
      className="board"
      onPointerMove={(e) => {
        const a = start.current;
        if (a && Math.hypot(e.clientX - a.x, e.clientY - a.y) > 4)
          setDrag(locate(e));
      }}
      onPointerCancel={() => {
        start.current = null;
        setDrag(null);
      }}
      onPointerUp={(e) => {
        if (!start.current) return;
        const { x, y } = locate(e),
          s =
            x >= 0 && x < 8 ? squares[Math.floor(y) * 8 + Math.floor(x)] : null;
        if (drag && legal.some((m) => m.to === s)) play(s);
        else if (start.current.toggle || drag) select(null);
        start.current = null;
        setDrag(null);
      }}
    >
      {squares.map((s, i) => {
        const p = game.get(s),
          target = legal.some((m) => m.to === s);
        return (
          <button
            key={s}
            aria-label={
              s +
              (p
                ? " " +
                  (p.color === "w" ? "white " : "black ") +
                  pieceName[p.type]
                : "")
            }
            className={
              "square " +
              ((i + (i >> 3)) % 2 ? "dark " : "") +
              ([last?.to, last?.from].includes(s) ? "recent " : "") +
              (enabled && s === selected ? "chosen " : "") +
              (game.inCheck() && p?.type === "k" && p.color === game.turn()
                ? "check"
                : "")
            }
            onPointerDown={(e) => choose(s, e)}
            onClick={(e) => {
              if (!e.detail) choose(s);
            }}
          >
            {coords && i % 8 === 0 && <b>{s[1]}</b>}
            {coords && i >= 56 && <em>{s[0]}</em>}
            {target && <i className={p ? "capture" : ""} />}
          </button>
        );
      })}
      {game
        .board()
        .flat()
        .filter(Boolean)
        .map((p) => {
          const s = p.square,
            i = squares.indexOf(s),
            held = drag && selected === s;
          return (
            <img
              alt=""
              draggable="false"
              key={keys[s]}
              className={"piece " + (held ? "held" : "")}
              style={{
                transform:
                  "translate(" +
                  (held ? drag.x - 0.5 : i % 8) * 100 +
                  "%," +
                  (held ? drag.y - 0.5 : i >> 3) * 100 +
                  "%)",
                zIndex: held ? 9 : s === last?.to ? 4 : 2,
              }}
              src={"/pieces/" + p.color + p.type.toUpperCase() + ".svg"}
            />
          );
        })}
      {hint && (
        <svg viewBox="0 0 80 80" className="arrow">
          <defs>
            <marker
              id="tip"
              markerWidth="3"
              markerHeight="3"
              refX="2"
              refY="1.5"
              orient="auto"
            >
              <path d="M0 0L3 1.5L0 3Z" fill="#ec7325" />
            </marker>
          </defs>
          {(() => {
            let a = squares.indexOf(hint.slice(0, 2)),
              b = squares.indexOf(hint.slice(2, 4));
            return (
              <line
                x1={(a % 8) * 10 + 5}
                y1={(a >> 3) * 10 + 5}
                x2={(b % 8) * 10 + 5}
                y2={(b >> 3) * 10 + 5}
                stroke="#ec7325"
                strokeWidth="2"
                markerEnd="url(#tip)"
              />
            );
          })()}
        </svg>
      )}
      {promo && (
        <div className="promotion">
          {["q", "r", "b", "n"].map((p) => (
            <button
              key={p}
              onClick={() => {
                move(promo.join("") + p);
                promote(null);
              }}
            >
              {pieceName[p]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
