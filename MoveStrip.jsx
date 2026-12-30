import React from "react";
import { Badge } from "./PostGame";

const Ply = React.memo(function Ply({
  m,
  index,
  locked,
  chosen,
  actions,
  coached,
  label,
}) {
  return (
    <button
      disabled={locked}
      className={chosen ? "picked" : ""}
      onClick={() => actions.current.jump(index + 1)}
    >
      {(m.color === "w" || index === 0) && (
        <small>
          {m.before.split(" ")[5]}
          {m.color === "w" ? "." : "…"}
        </small>
      )}
      {m.san}
      {coached && <Badge label={label} />}
    </button>
  );
});
export const MoveStrip = React.memo(function MoveStrip({
  log,
  actions,
  all,
  cursor,
  grades,
  locked,
}) {
  return (
    <div className="moves" ref={log}>
      {all.map((m, i) => (
        <Ply
          key={i}
          index={i}
          m={m}
          locked={locked}
          chosen={cursor === i + 1}
          actions={actions}
          coached={!!grades}
          label={grades?.[i]?.label}
        />
      ))}
    </div>
  );
});
