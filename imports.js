import { Chess } from "chess.js";
export function splitGames(text) {
  return text
    .trim()
    .replace(/\r/g, "")
    .split(/\n(?=\[Event\s+")|\n\s*\n(?=\[White\s+")/)
    .filter(Boolean);
}
export function playedDate(h) {
  const date = h.UTCDate || h.Date;
  if (!/^\d{4}\.\d\d\.\d\d$/.test(date)) return null;
  const time = h.UTCTime || h.StartTime;
  const value = Date.parse(
    date.replaceAll(".", "-") +
      "T" +
      (/^\d\d:\d\d:\d\d$/.test(time) ? time : "00:00:00") +
      "Z",
  );
  return Number.isFinite(value) ? value : null;
}
export function fromPgn(text, user, site, id) {
  const g = new Chess();
  g.loadPgn(text.trim());
  const h = g.getHeaders(),
    moves = g.history({ verbose: true });
  if (!moves.length || (h.Variant && h.Variant !== "Standard"))
    throw Error("Unsupported game");
  const side =
      user && h.Black?.toLowerCase() === user.toLowerCase() ? "b" : "w",
    other = side === "w" ? "Black" : "White";
  const key =
    site +
    "-" +
    user.toLowerCase() +
    "-" +
    (h.Link ||
      [h.Site, h.Date, h.White, h.Black, moves.map((m) => m.lan).join("")].join(
        "-",
      ));
  return {
    id,
    key,
    playedAt: playedDate(h),
    base: moves[0].before,
    moves: moves.map((m) => m.lan),
    side,
    tab: site,
    stored: true,
    elo: Number(h[other + "Elo"]) || null,
    opponent: h[other] || "Unknown",
    rows: [],
    outcome:
      { "1-0": "White wins", "0-1": "Black wins", "1/2-1/2": "Draw" }[
        h.Result
      ] || "",
  };
}
export function checkGame(g) {
  if (
    !Number.isSafeInteger(g.id) ||
    !["w", "b"].includes(g.side) ||
    typeof g.base !== "string" ||
    !Array.isArray(g.moves) ||
    !g.moves.length ||
    g.moves.length > 1500 ||
    typeof g.tab !== "string" ||
    typeof g.outcome !== "string" ||
    typeof g.opponent !== "string"
  )
    throw Error("Invalid game");
  const board = new Chess(g.base);
  for (const lan of g.moves) {
    if (typeof lan !== "string" || board.move(lan).lan !== lan)
      throw Error("Invalid move");
  }
  // Regrade restored positions locally. Never trust move suggestions embedded in files.
  return {
    ...g,
    elo: Number.isFinite(g.elo) ? g.elo : null,
    key: typeof g.key === "string" ? g.key : undefined,
    playedAt: Number.isFinite(g.playedAt) ? g.playedAt : null,
    stored: true,
    rows: [],
    timed: Array.isArray(g.timed) ? g.timed : [],
  };
}
