import React, { useState, useRef, useMemo } from "react";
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
function Board({ game, flip, move, hint, enabled, coords, moves, badge }) {
  const callback = useRef(move);
  React.useLayoutEffect(() => {
    callback.current = move;
  });
  const stable = React.useCallback((m) => callback.current(m), []);
  return (
    <Surface
      {...{ game, flip, hint, enabled, coords, moves, badge }}
      move={stable}
    />
  );
}
const Surface = React.memo(function Surface({
  game,
  flip,
  move,
  hint,
  enabled,
  coords,
  moves,
  badge,
}) {
  const [selected, select] = useState(null),
    [promo, promote] = useState(null);
  const start = useRef(null);
  React.useLayoutEffect(() => {
    release();
    select(null);
    promote(null);
  }, [game, enabled]);
  const { last, keys, pieces } = useMemo(() => {
    const history = moves ?? game.history({ verbose: true }),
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
    return {
      last,
      keys,
      pieces: game
        .board()
        .flat()
        .filter(Boolean)
        .sort((a, b) => keys[a.square].localeCompare(keys[b.square])),
    };
  }, [game, moves]);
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
    if (!enabled || promo || (e && (!e.isPrimary || e.button !== 0))) return;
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
      start.current = {
        el: e.currentTarget.parentNode.querySelector(
          '[data-square="' + s + '"]',
        ),
        s,
        x: e.clientX,
        y: e.clientY,
        toggle: s === selected,
      };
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
  function release() {
    const a = start.current;
    if (a?.drag) {
      a.el.classList.remove("held");
      a.el.style.transform = a.original;
    }
    start.current = null;
  }
  return (
    <div
      className="board"
      onPointerMove={(e) => {
        const a = start.current;
        if (a && Math.hypot(e.clientX - a.x, e.clientY - a.y) > 4) {
          if (!a.drag) {
            a.original = a.el.style.transform;
            a.el.classList.add("held");
            a.drag = true;
          }
          const { x, y } = locate(e);
          a.el.style.transform =
            "translate3d(" + (x - 0.5) * 100 + "%," + (y - 0.5) * 100 + "%,0)";
        }
      }}
      onPointerCancel={release}
      onPointerUp={(e) => {
        if (!start.current) return;
        const { x, y } = locate(e),
          s =
            x >= 0 && x < 8 ? squares[Math.floor(y) * 8 + Math.floor(x)] : null;
        const drag =
          start.current.drag ||
          Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) >
            4;
        if (drag && legal.some((m) => m.to === s)) play(s);
        else if (start.current.toggle || drag) select(null);
        release();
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
      {pieces.map((p) => {
        const s = p.square,
          i = squares.indexOf(s);
        return (
          <img
            alt=""
            draggable="false"
            data-square={s}
            key={keys[s]}
            className="piece"
            style={{
              transform:
                "translate3d(" + (i % 8) * 100 + "%," + (i >> 3) * 100 + "%,0)",
              zIndex: s === last?.to ? 4 : 2,
            }}
            src={"/pieces/" + p.color + p.type.toUpperCase() + ".svg"}
          />
        );
      })}
      {hint &&
        !selected &&
        (() => {
          const a = squares.indexOf(hint.slice(0, 2)),
            b = squares.indexOf(hint.slice(2, 4));
          const x = (a % 8) * 10 + 5,
            y = (a >> 3) * 10 + 5,
            dx = ((b % 8) - (a % 8)) * 10,
            dy = ((b >> 3) - (a >> 3)) * 10;
          const length = Math.hypot(dx, dy),
            angle = (Math.atan2(dy, dx) * 180) / Math.PI;
          return (
            <svg
              viewBox="0 0 80 80"
              className="arrow"
              aria-label={"Suggested move " + hint}
            >
              <g
                transform={
                  "translate(" + x + " " + y + ") rotate(" + angle + ")"
                }
              >
                <circle
                  r="3.9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth=".52"
                />
                <path
                  d={`M3.8 -.68 H${length - 4.1} v-1.55 L${length - 0.35} 0 L${length - 4.1} 2.23 V.68 H3.8Z`}
                  fill="currentColor"
                />
              </g>
            </svg>
          );
        })()}
      {badge && last && (
        <div
          className="marker"
          style={{
            left: ((squares.indexOf(last.to) % 8) + 0.78) * 12.5 + "%",
            top: ((squares.indexOf(last.to) >> 3) + 0.2) * 12.5 + "%",
          }}
        >
          {badge}
        </div>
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
});
export default Board;
