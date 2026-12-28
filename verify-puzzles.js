import { packFor, packPath, packCount } from "./puzzleBank.js";
import { Chess } from "chess.js";
import fs from "node:fs";
import assert from "node:assert/strict";
const ids = new Set();
for (let i = 0; i < packCount; i++) {
  const path = "public" + packPath(i);
  for (const [fen, line, , , id] of JSON.parse(fs.readFileSync(path))) {
    assert(!ids.has(id));
    assert.equal(packFor(id), i);
    ids.add(id);
    const g = new Chess(fen);
    for (const move of line.split(" ")) g.move(move);
  }
  console.log(i, ids.size);
}
