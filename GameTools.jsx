import React, { useState } from "react";
import { archive } from "./archive";
import { Chess } from "chess.js";
import { Download } from "lucide-react";
function backup(games) {
  const progress = {};
  for (const key of [
    "rating",
    "seen",
    "missed",
    "schedule",
    "daily",
    "repertoire",
    "done",
    "elo",
    "engine",
    "night",
    "depth",
    "sound",
    "coords",
    "boardPalette",
    "pieceSet",
    "gameMeter",
    "lines",
  ]) {
    try {
      progress[key] = JSON.parse(localStorage.getItem(key));
    } catch {}
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ version: 1, progress, games })], {
      type: "application/json",
    }),
  );
  a.download = "sq64-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
export function GameTools({ games, refresh }) {
  const [msg, say] = useState(""),
    [busy, wait] = useState(false);
  async function load(e) {
    e.preventDefault();
    const form = new FormData(e.target),
      user = form.get("player").trim(),
      site = form.get("site");
    wait(true);
    say("Looking for recent games…");
    try {
      const response = await fetch(
        "/api/games?" + new URLSearchParams({ site, user }),
      );
      if (!response.ok) throw Error();
      const entries = await response.json();
      let n = 0;
      for (const pgn of entries) {
        const g = new Chess();
        try {
          g.loadPgn(pgn);
        } catch {
          continue;
        }
        const h = g.getHeaders(),
          moves = g.history({ verbose: true });
        if (!moves.length || (h.Variant && h.Variant !== "Standard")) continue;
        const side = h.White?.toLowerCase() === user.toLowerCase() ? "w" : "b",
          other = side === "w" ? "Black" : "White";
        const key =
          site +
          "-" +
          user.toLowerCase() +
          "-" +
          (h.Link ||
            h.Site +
              "-" +
              h.Date +
              "-" +
              h.White +
              "-" +
              h.Black +
              "-" +
              moves.map((m) => m.lan).join(""));
        if (games.some((a) => a.key === key)) continue;
        await archive({
          id: Date.now() - n * 1000,
          key,
          base: moves[0].before,
          moves: moves.map((m) => m.lan),
          side,
          tab: site,
          stored: true,
          elo: Number(h[other + "Elo"]) || null,
          opponent: h[other],
          rows: [],
          outcome:
            { "1-0": "White wins", "0-1": "Black wins", "1/2-1/2": "Draw" }[
              h.Result
            ] || "",
        });
        n++;
      }
      await refresh();
      say(
        n
          ? "Imported " + n + ". Open a game to grade it."
          : "No new standard games found.",
      );
    } catch {
      say(
        "Could not load public games. Check the name or import PGN in Coach.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <details>
        <summary>Import by username</summary>
        <form className="importer" onSubmit={load}>
          <select name="site">
            <option>Lichess</option>
            <option>Chess.com</option>
          </select>
          <input name="player" placeholder="Username" required maxLength="32" />
          <button disabled={busy} className="primary">
            Import last 5 games
          </button>
        </form>
        <small role="status">{msg}</small>
      </details>
      <button onClick={() => backup(games)}>
        <Download />
        Export games and progress
      </button>
    </>
  );
}

import { Trends } from "./Review";
import { catName } from "./Opponent";
import { ChevronRight, X } from "lucide-react";
import { removeGame } from "./archive";
export function SavedGames({
  games,
  listGames,
  show,
  openReport,
  active,
  id,
  end,
  review,
  missed,
  scheduleSet,
  schedule,
  report,
}) {
  return (
    <>
      <GameTools
        {...{
          games,
          refresh: async () => listGames((await archive()).reverse()),
        }}
      />
      <div className="list saved">
        {games.length > 0 && <Trends games={games} />}

        {!games.length && (
          <p>Your Play and Coach games will appear here on this device.</p>
        )}
        {games.map((g) => (
          <div className="gameRow" key={g.id}>
            <button
              key={g.id}
              onClick={() => {
                show("");
                openReport(g);
                window.scrollTo(0, 0);
              }}
            >
              <span>
                {g.tab} · {g.opponent || catName(g.elo)} · {g.elo}
                <br />
                <small>
                  {new Date(g.id).toLocaleString()} ·{" "}
                  {Math.ceil(g.moves.length / 2)} moves
                  <br />
                  {g.outcome || "Unfinished"} · {g.rows?.length || 0}/
                  {g.moves.length} graded
                </small>
              </span>
              <ChevronRight />
            </button>
            <button
              aria-label="Delete game"
              disabled={active && id.current === g.id && !end}
              onClick={async () => {
                if (confirm("Delete this game from this browser?")) {
                  await removeGame(g.id);
                  const prefix = "game-" + g.id + "-";
                  review(missed.filter((k) => !k.startsWith(prefix)));
                  scheduleSet(
                    Object.fromEntries(
                      Object.entries(schedule).filter(
                        ([k]) => !k.startsWith(prefix),
                      ),
                    ),
                  );
                  if (report?.id === g.id) openReport(null);
                  listGames(games.filter((a) => a.id !== g.id));
                }
              }}
            >
              <X />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
