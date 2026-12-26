import React, { useState } from "react";
import { Chess } from "chess.js";
import { splitGames } from "./imports";
export function lineEntries(entry) {
  const [side, title, text] = entry.split("|");
  if (!title?.trim() || !text || !["w", "b"].includes(side)) throw Error();
  return text
    .split(/\n|;/)
    .filter((t) => t.trim())
    .map((branch, i) => {
      const g = new Chess();
      const line = branch
        .trim()
        .replace(/\d+\.+/g, " ")
        .trim()
        .split(/\s+/)
        .map((m) => g.move(m).san);
      if (line.length < (side === "b" ? 2 : 1)) throw Error();
      return (
        side + "|" + title + (i ? " · " + (i + 1) : "") + "|" + line.join(" ")
      );
    });
}
export function departures(games, entries) {
  const root = new Chess().fen(),
    lines = entries.map((e) => {
      const [side, title, path] = e.split("|");
      return { side, title, path: (path || "").split(" ") };
    });
  const out = [];
  for (const game of games) {
    if (game.base !== root) continue;
    const board = new Chess();
    let active = lines.filter((l) => l.side === game.side);
    for (const [i, lan] of game.moves.entries()) {
      const move = board.move(lan),
        next = active.filter((l) => l.path[i] === move.san);
      if (!next.length) {
        const candidates = active.filter((l) => l.path[i]);
        if (i && candidates.length && !active.some((l) => l.path.length === i))
          out.push([
            game.opponent,
            candidates[0].title,
            (i % 2 ? "Black" : "White") +
              " move " +
              (1 + Math.floor(i / 2)) +
              " · " +
              move.san +
              " instead of " +
              [...new Set(candidates.map((l) => l.path[i]))].join(" or "),
          ]);
        break;
      }
      active = next;
    }
  }
  return out;
}
export default function Lines({ defaults, repertoire, saveLines, games }) {
  const [edit, set] = useState(null),
    [message, say] = useState("");
  const deviations = React.useMemo(
    () => departures(games, [...defaults, ...repertoire]),
    [games, repertoire],
  );
  const [side, name, path] = (edit || "w||").split("|");
  return (
    <>
      <details>
        <summary>Manage lines and branches</summary>
        {repertoire.map((e) => (
          <div key={e} className="row">
            <b>{e.split("|")[1]}</b>
            <button onClick={() => set(e)}>Edit</button>
            <button
              onClick={() => {
                if (confirm("Delete this line?")) {
                  saveLines(repertoire.filter((l) => l !== e));
                  set(null);
                }
              }}
            >
              Delete
            </button>
          </div>
        ))}
        <form
          key={edit}
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.target);
            try {
              const list = lineEntries(
                [
                  data.get("color"),
                  data.get("name").replaceAll("|", ""),
                  data.get("moves"),
                ].join("|"),
              );
              if (!list.length) throw Error();
              saveLines([
                ...new Set([...repertoire.filter((l) => l !== edit), ...list]),
              ]);
              set(null);
              say("Saved " + list.length + " line(s).");
              e.target.reset();
            } catch {
              say("Use legal SAN from move one, one branch per row.");
            }
          }}
        >
          <input
            name="name"
            defaultValue={name}
            placeholder="Line name"
            required
          />
          <select defaultValue={side} name="color">
            <option value="w">White</option>
            <option value="b">Black</option>
          </select>
          <textarea
            name="moves"
            defaultValue={path}
            required
            placeholder={"e4 e5 Nf3 Nc6\ne4 c5 Nf3 d6"}
          />
          <small>
            Each row is a full branch from the starting position. Shared moves
            count as one path.
          </small>
          <button className="primary">Save line</button>
          <label>
            Import PGN
            <input
              type="file"
              accept=".pgn,.txt"
              onChange={async (e) => {
                const target = e.target,
                  form = target.form;
                try {
                  const lines = splitGames(await target.files[0].text()).map(
                    (p) => {
                      const g = new Chess();
                      g.loadPgn(p);
                      return g.history().join(" ");
                    },
                  );
                  form.elements.moves.value = lines.join("\n");
                  form.elements.name.value ||= target.files[0].name.replace(
                    /\.pgn$/i,
                    "",
                  );
                  say("Main lines loaded. Choose a side and save.");
                } catch {
                  say("Could not read PGN.");
                }
              }}
            />
          </label>
        </form>
        <small>{message}</small>
      </details>
      <details>
        <summary>
          Where games left your repertoire ({deviations.length})
        </summary>
        {deviations.length ? (
          deviations.map(([person, title, msg], i) => (
            <p key={i}>
              {title} vs {person}
              <br />
              <small>{msg}</small>
            </p>
          ))
        ) : (
          <p>No departures found in matching games.</p>
        )}
      </details>
    </>
  );
}
