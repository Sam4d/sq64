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
const coats = [
  "#f8ba64",
  "#c7d2dc",
  "#fff0cc",
  "#b59583",
  "#f3f3ed",
  "#8691b0",
];
const skies = [
  "#e7ae76",
  "#b5adda",
  "#a8cbd5",
  "#e7998a",
  "#e4c784",
  "#a6bd93",
  "#86a7dd",
];
export function Opponent({ elo }) {
  const id = Math.round((elo - 200) / 50),
    boss = elo >= 2100,
    stern = elo >= 1350;
  const coat = boss ? "#353446" : coats[id % coats.length],
    eye = boss ? "#ff6247" : "#ffd665";
  return (
    <svg
      viewBox="0 0 56 56"
      className="rival"
      aria-label={catName(elo)}
      role="img"
    >
      <rect width="56" height="56" fill={boss ? "#a04750" : skies[id % 7]} />
      <path d="M0 40L56 9V56H0" fill="#fff" opacity=".15" />
      <path d="M7 56Q12 40 28 40T49 56" fill={stern ? "#2a2931" : "#815749"} />
      <g stroke="#262139" strokeWidth="2.2" strokeLinejoin="round">
        <path
          d="M8 28L6 7 21 16Q28 14 35 16L50 7 48 28Q54 46 28 48Q2 46 8 28Z"
          fill={coat}
        />
        <path
          d="M10 13L17 19L11 23M46 13L39 19L45 23"
          fill="#c47b73"
          stroke="none"
        />
        {id % 3 === 1 ? (
          <path
            d="M12 25Q17 14 28 17L23 34H12Z"
            stroke="none"
            fill="#382538"
            opacity=".46"
          />
        ) : (
          <path
            d="M21 17L25 23L28 16L31 23L35 17"
            fill="#231e2a"
            opacity=".4"
            stroke="none"
          />
        )}
        {[-1, 1].map((sign) => (
          <g key={sign} transform={"translate(28 0) scale(" + sign + " 1)"}>
            <path
              fill={eye}
              d={
                stern
                  ? "M4 31L15 26Q15 38 4 31Z"
                  : "M4 30A5 5 0 1 1 14 30A5 5 0 1 1 4 30"
              }
            />
            <path d="M9 28v4M15 36l8-2m-8 5 7 2" strokeWidth="1.8" />
          </g>
        ))}
        <path d="M26 35h4l-2 2Z" fill="#e68d7e" />
        <path
          d="M23 40Q26 42 28 38Q30 42 33 40"
          fill="none"
          strokeWidth="1.5"
        />
        {boss ? (
          <path d="M18 15L15 3 24 9 28 2 33 9 41 3 38 15Z" fill="#ffc450" />
        ) : id % 4 === 0 ? (
          <path d="M17 16Q19 4 29 5Q40 5 40 16H12Z" fill="#545079" />
        ) : id % 4 === 2 ? (
          <g fill="none">
            <circle cx="19" cy="30" r="7" />
            <circle cx="37" cy="30" r="7" />
            <path d="M26 29H30" />
          </g>
        ) : null}
      </g>
    </svg>
  );
}
