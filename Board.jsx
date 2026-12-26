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
function Board({
  game,
  flip,
  move,
  hint,
  enabled,
  coords,
  moves,
  badge,
  setName = "polar",
}) {
  const callback = useRef(move);
  React.useLayoutEffect(() => {
    callback.current = move;
  });
  const stable = React.useCallback((m) => callback.current(m), []);
  return (
    <Surface
      {...{ game, flip, hint, enabled, coords, moves, badge, setName }}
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
  setName,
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
            src={"/" + setName + "/" + p.color + p.type.toUpperCase() + ".svg"}
          />
        );
      })}
      {hint && (
        <HintArrow
          squares={squares}
          hint={hint}
          dragging={!!selected}
          game={game}
        />
      )}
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

function HintArrow({ squares, hint, dragging, game }) {
  const from = hint.slice(0, 2),
    a = squares.indexOf(from);
  const x = (a % 8) * 10 + 5,
    y = (a >> 3) * 10 + 5;
  if (a < 0) return null;
  if (hint.length === 2) {
    // The arrow points *at* the source, never along the move.
    const inwardX = x > 65 ? -1 : 1,
      inwardY = y < 15 ? -1 : 1;
    return (
      <svg
        viewBox="0 0 80 80"
        className="arrow source"
        role="img"
        aria-label={
          "Move the " + pieceName[game.get(from).type] + " on " + from
        }
      >
        <g
          transform={
            "translate(" +
            x +
            " " +
            y +
            ") scale(" +
            inwardX +
            " " +
            inwardY +
            ")"
          }
        >
          <rect
            x="-4.65"
            y="-4.65"
            width="9.3"
            height="9.3"
            rx="1.4"
            stroke="currentColor"
            strokeWidth=".65"
            fill="none"
          />
          <path
            d="M5.15 -6.35L6.35 -5.15L4.7 -3.5L5.8 -2.4L2.15 -2.15L2.4 -5.8L3.5 -4.7Z"
            fill="currentColor"
            stroke="#382811"
            strokeLinejoin="round"
            strokeWidth=".22"
          />
        </g>
      </svg>
    );
  }
  const b = squares.indexOf(hint.slice(2, 4));
  if (b < 0) return null;
  const tx = (b % 8) * 10 + 5,
    ty = (b >> 3) * 10 + 5;
  const knight = game.get(from)?.type === "n";
  const horizontal = Math.abs(tx - x) > Math.abs(ty - y);
  const cx = knight && horizontal ? tx : x,
    cy = knight && !horizontal ? ty : y;
  const distance = Math.hypot(tx - cx, ty - cy);
  const u = (tx - cx) / distance,
    v = (ty - cy) / distance;
  const length = Math.hypot(tx - x, ty - y);
  const sx = x + 3.65 * (knight ? (cx - x) / 20 : (tx - x) / length);
  const sy = y + 3.65 * (knight ? (cy - y) / 20 : (ty - y) / length);
  return (
    <svg
      viewBox="0 0 80 80"
      className={"arrow route" + (knight ? " knight" : "")}
      role="img"
      aria-label={"Suggested move " + hint}
      opacity={dragging ? 0.7 : 1}
    >
      <circle
        cx={x}
        cy={y}
        r="3.8"
        stroke="currentColor"
        strokeWidth=".6"
        fill="none"
      />
      <path
        d={
          "M" +
          sx +
          " " +
          sy +
          (knight ? " L" + cx + " " + cy : "") +
          " L" +
          (tx - 3 * u) +
          " " +
          (ty - 3 * v)
        }
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        transform={
          "translate(" +
          tx +
          " " +
          ty +
          ") rotate(" +
          (Math.atan2(v, u) * 180) / Math.PI +
          ")"
        }
        d="M-.15 0L-3.95 -2.35V2.35Z"
        fill="currentColor"
      />
    </svg>
  );
}
