// Stockfish runs as a classic worker. Keep all its intermediate UCI output
// off the UI thread. The app only displays the final line for each MultiPV.
const sendResult = self.postMessage.bind(self);
let rows = [];
self.postMessage = (text) => {
  if (text === "uciok") return sendResult(text);
  if (typeof text !== "string") return;
  if (text.startsWith("info depth ")) {
    const i = text.indexOf(" multipv ");
    if (i !== -1 && text.includes(" score ") && text.includes(" pv "))
      rows[parseInt(text.slice(i + 9), 10) - 1] = text;
  } else if (text.startsWith("bestmove ")) {
    const analysis = rows.map((row) => {
      const match = row.match(/score (cp|mate) (-?\d+).* pv (.+)/);
      if (!match) return undefined;
      const [, kind, value, moves] = match;
      return {
        depth: parseInt(row.slice(11), 10),
        cp: kind === "mate" ? Math.sign(+value) * 10000 : +value,
        score: kind === "mate" ? "M" + value : (+value / 100).toFixed(2),
        moves: moves.trim().split(" "),
      };
    });
    rows = [];
    sendResult({ move: text.split(" ")[1], analysis });
  }
};
importScripts("/stockfish-19-lite-single.js");
