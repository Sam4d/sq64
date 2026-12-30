import React from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import Board from "./Board";
import { Appearance, resolveBoard } from "./Settings";

for (const night of [true, false]) {
  const palette = resolveBoard("Auto", night);
  assert.equal(palette, night ? "Brutalist Dark" : "Brutalist Light");
  assert.equal(resolveBoard(palette, !night), palette);
  assert.equal(resolveBoard("Walnut", night), "Walnut");
  const panel = render(
    <Appearance night={night} palette={palette} setName="flat" />,
  );
  assert.equal(panel.match(/aria-pressed="true"/g)?.length, 2);
  assert.match(panel, /Match interface/);
  assert.match(panel, /flat\/wN.svg/);
}
import { PlaySetup } from "./Play";
import { materialAt, Material } from "./Material";

for (const color of ["w", "random", "b"]) {
  const panel = render(
    <PlaySetup
      color={color}
      engine="Stockfish"
      elo={1200}
      time={5}
      inc={0}
      setElo={() => {}}
    />,
  );
  assert.equal(panel.match(/choiceTick/g)?.length, 1);
  assert.match(panel, /Start game/);
}
function position(line, fen) {
  const game = new Chess(fen);
  const moves = line.map((s) => game.move(s));
  const material = materialAt(game, moves);
  for (const flip of [true, false]) {
    const board = render(
      <Board
        game={game}
        moves={moves}
        flip={flip}
        plan={{ drawing: false, marks: [] }}
      />,
    );
    assert.equal(board.match(/class="square /g)?.length, 64);
    assert.equal(
      board.match(/class="piece"/g)?.length,
      game.board().flat().filter(Boolean).length,
    );
    assert.equal(board.includes("landing take"), !!moves.at(-1)?.captured);
    assert.equal(board.includes(' check"'), game.inCheck());
  }
  return material;
}
assert.equal(render(<Material {...position([]).w} color="w" />), "");
const ep = position(["e4", "a6", "e5", "d5", "exd6"]);
assert.equal(ep.w.lead, 1);
assert.match(
  render(<Material {...ep.w} color="w" />),
  /Captured 1 pawn. Material \+1/,
);
assert.equal(position(["e4", "d5", "exd5", "Qxd5"]).b.lead, 0);
assert.equal(position(["a8=Q+"], "4k3/P7/8/8/8/8/8/4K3 w - - 0 1").w.lead, 9);
position(["f3", "e5", "g4", "Qh4#"]);
position(["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "O-O"]);
