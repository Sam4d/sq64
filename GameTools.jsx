import { storageKey } from "./progress";
import React, { useState } from "react";
import { archive } from "./archive";
import { mergeGames, cacheReview } from "./archive";
import { fromPgn, checkGame, splitGames } from "./imports";
import { timeline, useGrades } from "./analysis";
import { Download } from "lucide-react";
const keys = [
  "ratingLog",
  "placement",
  "caution",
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
  "puzzleBatch",
  "pieceSet",
  "icySeaInstalled",
  "gameMeter",
  "lines",
];
function backup(games) {
  const progress = {};
  for (const key of keys) {
    try {
      progress[key] = JSON.parse(localStorage.getItem(storageKey(key)));
    } catch {}
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ version: 1, progress, games })], {
      type: "application/json",
    }),
  );
  a.download = "rooked-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function GradeQueue({ list, book, finished, step }) {
  const game = list[0];
  const history = React.useMemo(() => timeline(game.base, game.moves), [game]);
  const rows = useGrades(history, book, true, 11, game.rows);
  React.useEffect(() => {
    if (rows.at(-1)?.error) finished("Grading interrupted. Retry to continue.");
    else if (rows.length === history.length && rows.every((r) => r.label))
      cacheReview(game, rows).then(
        () => step(list.slice(1)),
        () => finished("Could not save grades."),
      );
  }, [rows]);
  return (
    <small>
      {list.length} games left · {rows.length} / {history.length} moves
    </small>
  );
}
export function GameTools({ games, refresh, book, active }) {
  const [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [limit, cap] = useState(5),
    [queue, step] = useState([]);
  async function importEntries(entries, user, site) {
    const keys = new Set(games.map((g) => g.key)),
      ids = new Set(games.map((g) => g.id)),
      fresh = [];
    let id = Date.now();
    for (const text of entries) {
      while (ids.has(id)) id--;
      try {
        const g = fromPgn(text, user, site, id--);
        if (!keys.has(g.key)) {
          fresh.push(g);
          keys.add(g.key);
        }
      } catch {}
    }
    await mergeGames(fresh);
    await refresh();
    say(
      "Imported " +
        fresh.length +
        " games. " +
        (entries.length - fresh.length) +
        " duplicates or unsupported games.",
    );
  }
  async function run(task) {
    wait(true);
    say("Working…");
    try {
      await task();
    } catch {
      say(
        "Could not complete this action. Check the file, username or connection.",
      );
    } finally {
      wait(false);
    }
  }
  async function restore(file) {
    const data = JSON.parse(await file.text());
    if (data.version !== 1 || !Array.isArray(data.games) || !data.progress)
      throw Error();
    const fresh = data.games
      .filter(
        (g) =>
          !games.some((old) => old.id === g.id || (g.key && g.key === old.key)),
      )
      .map(checkGame);
    if (
      !confirm(
        "Add " +
          fresh.length +
          " missing games and replace saved preferences and practice progress? Existing games are kept.",
      )
    )
      return;
    await mergeGames(fresh);
    for (const key of keys)
      if (data.progress[key] != null)
        localStorage.setItem(
          storageKey(key),
          JSON.stringify(data.progress[key]),
        );
    location.reload();
  }
  const onFile = (callback) => (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (f) run(() => callback(f));
  };
  async function finished(note) {
    step([]);
    say(note);
    await refresh();
  }
  return (
    <>
      <details>
        <summary>Import by username</summary>
        <form
          className="importer"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.target),
              user = form.get("player").trim(),
              site = form.get("site");
            run(async () => {
              const r = await fetch(
                "/api/games?" + new URLSearchParams({ user, site, limit }),
              );
              if (!r.ok) throw Error();
              await importEntries(await r.json(), user, site);
            });
          }}
        >
          <select name="site">
            <option>Lichess</option>
            <option>Chess.com</option>
          </select>
          <input name="player" placeholder="Username" required maxLength={32} />
          <input
            type="number"
            min="1"
            max="50"
            value={limit}
            onChange={(e) => cap(e.target.value)}
            aria-label="Game limit"
            required
          />
          <button disabled={busy} className="primary">
            Import last {limit} games
          </button>
          <small>
            Up to 50 games. Chess.com uses the latest monthly archive.
          </small>
        </form>
      </details>
      <details>
        <summary>PGN files and backups</summary>
        <div className="toolStack">
          <input
            id="pgnPlayer"
            placeholder="Your PGN name (defaults to White)"
          />
          <label>
            Import PGN
            <input
              disabled={busy}
              type="file"
              accept=".pgn,.txt"
              onChange={onFile(async (f) =>
                importEntries(
                  splitGames(await f.text()),
                  document.getElementById("pgnPlayer").value.trim(),
                  "PGN",
                ),
              )}
            />
          </label>
          <label>
            Restore JSON backup
            <input
              disabled={active || busy}
              type="file"
              accept=".json"
              onChange={onFile(restore)}
            />
          </label>
          <button
            onClick={() =>
              run(async () =>
                say(
                  (await navigator.storage?.persist?.())
                    ? "Persistent storage granted."
                    : "Browser did not grant persistent storage. Keep a backup.",
                ),
              )
            }
          >
            Request persistent storage
          </button>
        </div>
      </details>
      <button onClick={() => backup(games)}>
        <Download />
        Export games and progress
      </button>
      {queue.length ? (
        <>
          <GradeQueue
            key={queue[0].id}
            {...{ list: queue, book, finished }}
            step={(rest) =>
              rest.length ? step(rest) : finished("Grading complete.")
            }
          />
          <button onClick={() => finished("Grading stopped.")}>
            Stop grading
          </button>
        </>
      ) : (
        <button
          disabled={active || busy}
          onClick={() => {
            const pending = games.filter(
              (g) =>
                g.rows?.length !== g.moves.length ||
                g.rows?.some((r) => r.baseline == null),
            );
            step(pending);
            say(
              pending.length
                ? "Keep Games open while grading."
                : "All games graded.",
            );
          }}
        >
          Grade all
        </button>
      )}
      <small role="status">{msg}</small>
    </>
  );
}
import { Trends } from "./Review";
import { catName } from "./Opponent";
import { ChevronRight, X } from "lucide-react";
import { removeGame } from "./archive";
export function SavedGames({
  book,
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
          book,
          active,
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
                  {g.playedAt
                    ? new Date(g.playedAt).toLocaleString()
                    : g.key
                      ? "Date unknown"
                      : new Date(g.id).toLocaleString()}{" "}
                  · {Math.ceil(g.moves.length / 2)} moves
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
