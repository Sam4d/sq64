import React from "react";

// One name for every 50-point stop, from 200 to 2800.
export const names = [
  "Breadstick",
  "Sir Purrs-a-Lot",
  "Chairman Meow",
  "Tuna Turner",
  "Paw McCartney",
  "Biscuit Bandit",
  "Purrito",
  "Baron von Beans",
  "Meowzart",
  "Mittens McGee",
  "Captain Catnip",
  "Napoleon Bonapaw",
  "Paw & Order",
  "Count Fluffula",
  "Gambit Goblin",
  "The Catfather",
  "Sir Forks-a-Lot",
  "Bishop Biscuit",
  "Pawn Soloist",
  "Furmidable",
  "Bobby Whiskers",
  "Pawshank",
  "Rook Rascal",
  "Clawdius",
  "En Pawssant",
  "Feline Felon",
  "Check Meowt",
  "Purrjury",
  "The Pin Panther",
  "Whisker Warden",
  "Forklift Fang",
  "Rook Reaper",
  "Purrlock Holmes",
  "Professor Claw",
  "Kattacker",
  "Yarnageddon",
  "Meowchiavelli",
  "Knight Terror",
  "Pawsecutor",
  "Claw and Dagger",
  "Fang of F6",
  "Cataclysm",
  "Meowstrocity",
  "The Ninth Life",
  "Duke of Doom",
  "Nyx the Unfed",
  "Lord Checkmew",
  "The Purrge",
  "Grandmeowster Grim",
  "Count Catastrophe",
  "Claws of Oblivion",
  "The Final Hiss",
  "Meowmageddon",
];
export function catName(elo) {
  return names[
    Math.max(0, Math.min(names.length - 1, Math.round((elo - 200) / 50)))
  ];
}
export function Opponent({ elo }) {
  return (
    <img
      src={"/cats/" + elo + ".webp"}
      className="rival"
      alt={catName(elo)}
      draggable="false"
    />
  );
}
