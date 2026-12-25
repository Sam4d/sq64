import { Chess } from "chess.js";
import { courses } from "./courses.js";
import fs from "node:fs";
for (let [title, , line, pre, fen] of courses) {
  let g = new Chess(fen);
  for (let m of [pre, line].filter(Boolean).join(" ").split(" "))
    g.move(m, { strict: true });
}
for (const [fen, moves] of JSON.parse(fs.readFileSync("public/puzzles.json"))) {
  let g = new Chess(fen);
  for (let m of moves.split(" ")) g.move(m);
}
