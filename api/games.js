// Keep the upstream hosts fixed. Only public games are requested.
export default async function games(req, res) {
  const { user, site } = req.query;
  const limit = Math.max(1, Math.min(50, parseInt(req.query.limit) || 5));
  if (
    !/^[\w-]{1,32}$/.test(user || "") ||
    !["Lichess", "Chess.com"].includes(site)
  )
    return res.status(400).end();
  async function get(url, json = false) {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "sq64/1.0 (https://sq64-plum.vercel.app)",
        Accept: json ? "application/json" : "application/x-chess-pgn",
      },
      signal: AbortSignal.timeout(12500),
    });
    if (
      !response.ok ||
      response.headers.get("content-type")?.includes("text/html")
    )
      throw Error();
    return json ? response.json() : response.text();
  }
  try {
    let entries = [];
    if (site === "Lichess") {
      const text = await get(
        "https://lichess.org/api/games/user/" +
          user +
          "?max=" +
          limit +
          "&clocks=false",
      );
      entries = text
        .trim()
        .split(/\n(?=\[Event ")/)
        .filter(Boolean);
    } else {
      const root =
        "https://api.chess.com/pub/player/" + user.toLowerCase() + "/games/";
      const latest = (await get(root + "archives", true)).archives
        .at(-1)
        ?.match(/\d{4}\/\d{2}$/)?.[0];
      if (latest)
        entries = (await get(root + latest, true)).games
          .filter((g) => g.rules === "chess" && g.pgn)
          .slice(-limit)
          .reverse()
          .map((g) => g.pgn);
    }
    res.setHeader("Cache-Control", "public, s-maxage=300");
    return res.status(200).json(entries);
  } catch {
    return res.status(502).json({ error: "Public games unavailable" });
  }
}
