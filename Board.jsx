import { PieceSet, pieceUrl } from "./pieces";
import { cue } from "./sound";
import React, { useState, useRef, useMemo } from "react";
import { PencilLine, Eraser, Check } from "lucide-react";
import { Chess } from "chess.js";
const letters = "abcdefgh";
const whiteSquares = Array.from(
  { length: 64 },
  (_, i) => letters[i % 8] + (8 - (i >> 3)),
);
const blackSquares = [...whiteSquares].reverse();
const ordinal = Object.fromEntries(whiteSquares.map((s, i) => [s, i]));

export const pieceName = {
  r: "rook",
  b: "bishop",
  k: "king",
  p: "pawn",
  q: "queen",
  n: "knight",
};
export function usePlan(position) {
  const [drawing, setDrawing] = useState(false);
  const [marks, mark] = useState([]);
  React.useLayoutEffect(() => {
    setDrawing(false);
    if (marks.length) mark([]);
  }, [position]);
  React.useEffect(() => {
    function escape(e) {
      if (e.key === "Escape") {
        setDrawing(false);
        mark([]);
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  return useMemo(
    () => ({ drawing, setDrawing, marks, mark }),
    [drawing, marks],
  );
}
export function PlanTools({ plan }) {
  const { drawing, setDrawing, marks, mark } = plan;
  return (
    <div className="planTools">
      {marks.length > 0 && (
        <button
          aria-label="Clear markings"
          title="Clear markings"
          onClick={() => mark([])}
        >
          <Eraser />
        </button>
      )}
      <button
        aria-label={drawing ? "Done" : "Plan"}
        title="Tap a square to mark it red. Drag to draw an arrow."
        aria-pressed={drawing}
        onClick={() => setDrawing(!drawing)}
      >
        {drawing ? <Check /> : <PencilLine />}
        {drawing ? "Done" : "Plan"}
      </button>
    </div>
  );
}
function Board({
  game,
  flip,
  move,
  hint,
  enabled,
  coords,
  moves,
  badge,
  waiting,
  pre,
  premove,
  wrong,
  plan,
}) {
  const callback = useRef(move);
  React.useLayoutEffect(() => {
    callback.current = move;
  });
  const stable = React.useCallback(
    (m, legal) => callback.current(m, legal),
    [],
  );
  return (
    <Surface
      {...{
        game,
        flip,
        hint,
        enabled,
        coords,
        moves,
        badge,
        waiting,
        pre,
        premove,
        wrong,
        plan,
      }}
      move={stable}
    />
  );
}
// Coordinates and input targets are fixed until the board flips. Update only
// the positions and highlights that changed, without replacing pointer targets.
const Grid = React.memo(function Grid({
  squares,
  coords,
  choose,
  checkSquare,
}) {
  return squares.map((s, i) => (
    <button
      key={s}
      className={"square " + (s === checkSquare ? " check" : "")}
      onPointerDown={(e) => choose.current(s, e)}
      onClick={(e) => {
        if (!e.detail) choose.current(s);
      }}
    >
      {coords && i % 8 === 0 && <b>{s[1]}</b>}
      {coords && i >= 56 && <em>{s[0]}</em>}
    </button>
  ));
});
const Surface = React.memo(function Surface({
  game,
  flip,
  move,
  hint,
  enabled,
  coords,
  moves,
  badge,
  waiting,
  pre,
  premove,
  wrong,
  plan,
}) {
  const setName = React.useContext(PieceSet);

  const [selected, select] = useState(null),
    [promo, promote] = useState(null);
  const start = useRef(null);
  const boardRef = useRef(null);
  const dropped = useRef(null);
  const squares = flip ? blackSquares : whiteSquares;
  const checked = useMemo(() => (game.inCheck() ? game.turn() : null), [game]);
  // Keep manual drops on the destination through the React commit. A
  // rejected move or a queued premove still returns to its source.
  React.useLayoutEffect(() => {
    const a = dropped.current;
    if (!a) return;
    dropped.current = null;
    clearDrag(a);
  });

  const marking = useRef(null);
  const [preview, draw] = useState("");
  const { drawing, marks, mark } = plan;
  function toggle(key) {
    mark((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }
  function at(e) {
    const { x, y } = locate(e);
    return x >= 0 && x < 8 && y >= 0 && y < 8
      ? squares[Math.floor(y) * 8 + Math.floor(x)]
      : null;
  }
  React.useLayoutEffect(() => {
    release();
    marking.current = null;
    draw("");
    select(null);
    promote(null);
  }, [game, enabled, drawing, waiting]);
  const rootFen = moves?.[0]?.before || (!moves?.length ? game.fen() : null);
  const initialKeys = useMemo(() => {
    if (moves == null) return null;
    const base = moves.length ? new Chess(rootFen) : game;
    return Object.fromEntries(
      base
        .board()
        .flat()
        .filter(Boolean)
        .map((p) => [p.square, p.square + p.color + p.type]),
    );
  }, [rootFen, moves == null]);
  const { last, keys, pieces } = useMemo(() => {
    const history = moves ?? game.history({ verbose: true }),
      last = history.at(-1);
    const keys = { ...initialKeys };
    if (!initialKeys)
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
        .sort(
          (a, b) =>
            ordinal[keys[a.square].slice(0, 2)] -
            ordinal[keys[b.square].slice(0, 2)],
        ),
    };
  }, [game, moves]);
  // Populate destinations after paint, retaining the direct lookup for
  // inputs that arrive first. Each immutable board has its own cache.
  const destinations = useMemo(() => new Map(), [game]);
  React.useEffect(() => {
    if (!enabled || waiting || !window.requestIdleCallback) return;
    const idle = window.requestIdleCallback((deadline) => {
      if (deadline.timeRemaining() < 6) return;
      const groups = new Map();
      for (const m of game.moves({ verbose: true })) {
        if (!groups.has(m.from)) groups.set(m.from, []);
        groups.get(m.from).push(m);
      }
      for (const [s, list] of groups) destinations.set(s, list);
    });
    return () => window.cancelIdleCallback(idle);
  }, [game, enabled, waiting, destinations]);
  const legal = useMemo(() => {
    if (!selected) return [];
    if (!waiting)
      return enabled
        ? (destinations.get(selected) ??
            game.moves({ square: selected, verbose: true }))
        : [];
    const parts = game.fen().split(" ");
    parts[1] = waiting;
    parts[3] = "-";
    const virtual = new Chess(parts.join(" "));
    const options = virtual.moves({ square: selected, verbose: true });
    if (game.get(selected)?.type === "p") {
      const rank = +selected[1] + (waiting === "w" ? 1 : -1);
      for (const dx of [-1, 1]) {
        const f = letters[letters.indexOf(selected[0]) + dx];
        if (f && !game.get(f + rank))
          options.push({ to: f + rank, promotion: rank === 8 || rank === 1 });
      }
    }
    return options;
  }, [selected, waiting, game, enabled, destinations]);
  function play(to) {
    if (legal.some((m) => m.to === to && m.promotion)) promote([selected, to]);
    else if (waiting) pre(selected + to);
    else
      move(
        selected + to,
        legal.find((m) => m.to === to),
      );
    select(null);
  }
  const chooseRef = useRef(null);
  React.useLayoutEffect(() => {
    chooseRef.current = choose;
  });
  function choose(s, e) {
    if (promo || (e && !e.isPrimary) || start.current) return;
    if (drawing || e?.button === 2) {
      select(null);
      if (!e) {
        toggle(s);
        return;
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      marking.current = { square: s, id: e.pointerId };
      return;
    }
    if (e && e.button !== 0) return;
    if (marks.length) mark([]);
    if (waiting) pre("");
    else if (!enabled) return;
    if (legal.some((m) => m.to === s)) {
      play(s);
      return;
    }
    if (game.get(s)?.color !== (waiting || game.turn())) {
      if (selected && !waiting) cue("illegal");
      select(null);
      return;
    }
    if (e) {
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current = {
        id: e.pointerId,
        handle: e.currentTarget,
        bounds: boardRef.current.getBoundingClientRect(),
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
    const r = start.current?.bounds ?? boardRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - r.x) * 8) / r.width,
      y: ((e.clientY - r.y) * 8) / r.height,
    };
  }
  // Drag offsets never overwrite the position React owns. Discarding the
  // offset always reveals the latest position, even after a bot capture.
  function clearDrag(a) {
    a.el.classList.remove("held");
    a.el.style.removeProperty("--drag");
  }
  function release() {
    const a = start.current;
    if (a?.drag) clearDrag(a);
    if (a?.handle.hasPointerCapture(a.id)) a.handle.releasePointerCapture(a.id);
    start.current = null;
  }
  React.useLayoutEffect(() => {
    const board = boardRef.current;
    // Pointer capture routes the stream here even when the finger leaves
    // the board. No layout reads or React updates on a piece drag.
    function track(e) {
      const a = start.current;
      if (!a) {
        const pending = marking.current;
        if (pending?.id === e.pointerId) {
          const to = at(e);
          draw(to && to !== pending.square ? pending.square + to : "");
        }
        return;
      }
      if (a.id !== e.pointerId) return;
      if (!a.drag) {
        if ((e.clientX - a.x) ** 2 + (e.clientY - a.y) ** 2 <= 16) return;
        a.el.classList.add("held");
        a.drag = true;
      }
      const r = a.bounds;
      const x = ((e.clientX - r.left) * 800) / r.width - 50,
        y = ((e.clientY - r.top) * 800) / r.height - 50;
      a.el.style.setProperty("--drag", "translate3d(" + x + "%," + y + "%,0)");
    }
    function refresh() {
      if (start.current) start.current.bounds = board.getBoundingClientRect();
    }
    function cancel(e) {
      if (e.type === "blur" || start.current?.id === e.pointerId) {
        release();
        select(null);
      }
      if (e.type === "blur" || marking.current?.id === e.pointerId) {
        marking.current = null;
        draw("");
      }
    }
    window.addEventListener("blur", cancel);
    board.addEventListener("lostpointercapture", cancel);
    board.addEventListener("pointermove", track, { passive: true });
    window.addEventListener("resize", refresh);
    window.addEventListener("scroll", refresh, true);
    return () => {
      window.removeEventListener("blur", cancel);
      board.removeEventListener("lostpointercapture", cancel);
      board.removeEventListener("pointermove", track);
      window.removeEventListener("resize", refresh);
      window.removeEventListener("scroll", refresh, true);
    };
  }, [flip]);
  const previousSquares = useRef([]);
  const labels = useMemo(
    () =>
      squares.map((s) => {
        const p = game.get(s);
        return p
          ? s +
              " " +
              (p.color === "w" ? "white " : "black ") +
              pieceName[p.type]
          : s;
      }),
    [squares, game],
  );
  React.useLayoutEffect(() => {
    const nodes = boardRef.current.children;
    const targets = new Set(legal.map((m) => m.to));
    for (let i = 0; i < 64; i++) {
      const s = squares[i],
        label = labels[i],
        target = targets.has(s);
      const occupied = label !== s;
      const classes =
        "square " +
        (wrong === s
          ? "wrong "
          : waiting && premove?.includes(s)
            ? "queued "
            : "") +
        (marks.includes(s) ? "marked " : "") +
        ((i + (i >> 3)) % 2 ? "dark " : "") +
        (last?.to === s || last?.from === s ? "recent " : "") +
        (enabled && s === selected ? "chosen " : "") +
        (checked && label.endsWith(" king") && game.get(s)?.color === checked
          ? "check"
          : "") +
        (target ? (occupied ? " captureTarget" : " legalTarget") : "");
      const old = previousSquares.current[i];
      if (old?.square !== s || old.label !== label)
        nodes[i].setAttribute("aria-label", label);
      if (old?.square !== s || old.classes !== classes)
        nodes[i].className = classes;
      previousSquares.current[i] = { square: s, label, classes };
    }
  }, [
    squares,
    labels,
    game,
    legal,
    wrong,
    waiting,
    premove,
    marks,
    last,
    enabled,
    selected,
    checked,
  ]);
  const images = useMemo(
    () =>
      pieces.map((p) => {
        const s = p.square,
          i = flip ? 63 - ordinal[s] : ordinal[s];
        return (
          <img
            key={keys[s]}
            alt=""
            draggable="false"
            data-square={s}
            className="piece"
            style={{
              transform:
                "translate3d(" + (i % 8) * 100 + "%," + (i >> 3) * 100 + "%,0)",
              "--wave": Math.abs((i % 8) - 3.5) * 24 + "ms",
              zIndex: s === last?.to ? 4 : 2,
            }}
            src={pieceUrl(setName, p.color, p.type)}
          />
        );
      }),
    [pieces, keys, flip, last, setName],
  );
  return (
    <div
      ref={boardRef}
      className={"board" + (drawing ? " planning" : "")}
      onContextMenu={(e) => e.preventDefault()}
      onPointerCancel={() => {
        release();
        select(null);
        marking.current = null;
        draw("");
      }}
      onPointerUp={(e) => {
        const pending = marking.current;
        if (pending?.id === e.pointerId) {
          const to = at(e);
          if (to) toggle(to === pending.square ? to : pending.square + to);
          draw("");
          marking.current = null;
          return;
        }
        if (start.current?.id !== e.pointerId) return;
        const { x, y } = locate(e),
          s =
            x >= 0 && x < 8 ? squares[Math.floor(y) * 8 + Math.floor(x)] : null;
        const drag =
          start.current.drag ||
          Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) >
            4;
        if (drag && legal.some((m) => m.to === s)) {
          if (
            start.current.drag &&
            !waiting &&
            !legal.some((m) => m.to === s && m.promotion)
          ) {
            dropped.current = start.current;
            start.current = null;
          }
          play(s);
        } else if (start.current.toggle || drag) {
          if (!waiting && drag && s && s !== start.current.s) cue("illegal");
          select(null);
        }
        release();
      }}
    >
      <Grid
        squares={squares}
        coords={coords}
        choose={chooseRef}
        checkSquare={
          checked ? game.findPiece({ color: checked, type: "k" })[0] : null
        }
      />
      {last && (
        <span
          aria-hidden="true"
          key={last.from + last.to}
          className={last.captured ? "landing take" : "landing"}
          style={{
            left: ((squares.indexOf(last.to) % 8) + 0.08) * 12.5 + "%",
            top: ((squares.indexOf(last.to) >> 3) + 0.08) * 12.5 + "%",
          }}
        />
      )}
      {images}
      {[...new Set([...marks, preview])]
        .filter((m) => m.length === 4)
        .map((m) => (
          <HintArrow key={m} hint={m} game={game} squares={squares} manual />
        ))}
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
                (waiting ? pre : move)(promo.join("") + p);
                promote(null);
              }}
            >
              <img alt="" src={pieceUrl(setName, waiting || game.turn(), p)} />
              {pieceName[p]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
});
export default Board;

function HintArrow({ squares, hint, dragging, game, manual = false }) {
  const from = hint.slice(0, 2),
    a = squares.indexOf(from);
  const x = (a % 8) * 10 + 5,
    y = (a >> 3) * 10 + 5;
  if (a < 0) return null;
  if (hint.length === 2) {
    return (
      <svg
        viewBox="0 0 80 80"
        className="arrow source"
        role="img"
        aria-label={
          "Move the " + pieceName[game.get(from).type] + " on " + from
        }
      >
        <circle
          cx={x}
          cy={y}
          r="4.52"
          stroke="currentColor"
          strokeWidth=".72"
          fill="none"
        />
      </svg>
    );
  }
  const b = squares.indexOf(hint.slice(2, 4));
  if (b < 0) return null;
  const tx = (b % 8) * 10 + 5,
    ty = (b >> 3) * 10 + 5;
  const knight =
    Math.abs((tx - x) * (ty - y)) === 200 &&
    (manual || game.get(from)?.type === "n");
  const horizontal = Math.abs(tx - x) > Math.abs(ty - y);
  const cx = knight && horizontal ? tx : x,
    cy = knight && !horizontal ? ty : y;
  const distance = Math.hypot(tx - cx, ty - cy);
  const u = (tx - cx) / distance,
    v = (ty - cy) / distance;
  const length = Math.hypot(tx - x, ty - y);
  const sx =
    x + (manual ? 0 : 3.65) * (knight ? (cx - x) / 20 : (tx - x) / length);
  const sy =
    y + (manual ? 0 : 3.65) * (knight ? (cy - y) / 20 : (ty - y) / length);
  return (
    <svg
      viewBox="0 0 80 80"
      className={
        (manual ? "arrow planRoute" : "arrow route") + (knight ? " knight" : "")
      }
      role="img"
      aria-label={(manual ? "Plan " : "Suggested move ") + hint}
      opacity={dragging ? 0.7 : 1}
    >
      {!manual && (
        <circle
          cx={x}
          cy={y}
          r="3.8"
          stroke="currentColor"
          strokeWidth=".6"
          fill="none"
        />
      )}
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
