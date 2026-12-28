// Lichess puzzle IDs determine the pack, so old links and reviews need no index download.
export const packCount = 32;
export function packFor(id) {
  let n = 0;
  for (const c of id) n = (31 * n + c.charCodeAt(0)) % packCount;
  return n;
}
export const packPath = (i) =>
  i ? "/puzzles/" + i + ".json" : "/puzzles.json";
const packs = new Map();
export async function getPack(i) {
  if (!packs.has(i)) {
    const request = fetch(packPath(i))
      .then((r) => {
        if (!r.ok) throw Error("Puzzle download failed");
        return r.json();
      })
      .catch((error) => {
        if (packs.get(i) === request) packs.delete(i);
        throw error;
      });
    if (packs.size >= 3) packs.delete(packs.keys().next().value);
    packs.set(i, request);
  }
  return packs.get(i);
}
export function choosePuzzle(rows, theme, rating, seen, current) {
  let best,
    lowest = Infinity;
  const pattern = theme === "All themes" ? null : " " + theme + " ";
  for (const row of rows) {
    if (pattern && !(" " + row[3] + " ").includes(pattern)) continue;
    const score =
      Math.abs((row[2] ?? rating) - rating) +
      Math.random() * 180 +
      (seen.has(row[4]) ? 4000 : 0) +
      (row[4] === current ? 8000 : 0);
    if (score < lowest) {
      lowest = score;
      best = row;
    }
  }
  return best;
}
