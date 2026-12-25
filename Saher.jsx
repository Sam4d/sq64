import React from "react";
export default function Saher({ mood }) {
  const happy = ["Brilliant", "Best", "Great", "Solved"].includes(mood);
  const concerned = ["Mistake", "Miss", "Blunder"].includes(mood);
  return (
    <svg
      className={"cat " + (happy ? "happy" : concerned ? "concerned" : "")}
      viewBox="0 0 128 128"
      role="img"
      aria-label="Saher the cat"
    >
      <defs>
        {Object.entries({
          fur: ["#ffdf97", "#ffa557", "#c6542d"],
          cream: ["#fffefa", "#fff2d2", "#e8b080"],
          ear: ["#ffcbad", "#f48373", "#b34d42"],
          eye: ["#658382", "#253139", "#1c1523"],
          scarf: ["#99eed4", "#219d7e", "#07554e"],
          gold: ["#ffffb9", "#ffc957", "#ba6021"],
        }).map(([id, c]) => (
          <radialGradient key={id} id={id} cx=".38" cy=".26" r=".76">
            <stop stopColor={c[0]} />
            <stop offset=".68" stopColor={c[1]} />
            <stop offset="1" stopColor={c[2]} />
          </radialGradient>
        ))}
      </defs>
      <ellipse cx="66" cy="118" rx="45" ry="5" fill="#432315" opacity=".18" />
      <path d="M32 115 Q28 69 64 70T98 115Z" fill="url(#fur)" />
      <path d="M41 94 Q64 124 88 94L94 84H35Z" fill="url(#scarf)" />
      <circle cx="64" cy="105" r="9" fill="url(#gold)" />
      <path d="M59 108h10m-5 0v4" stroke="#ab5e24" strokeWidth="2" />
      <g className="head">
        {[false, true].map((t) => (
          <g
            key={String(t)}
            transform={t ? "translate(128 0) scale(-1 1)" : ""}
          >
            <g className="ear">
              <path d="M14 59Q4 3 20 8Q36 12 51 29Z" fill="url(#fur)" />
              <path d="M19 45Q13 11 23 18Q36 25 38 32Z" fill="url(#ear)" />
            </g>
          </g>
        ))}
        <path
          d="M10 65C7 39 31 21 53 21L48 14Q58 14 65 20L73 12L74 21C99 23 120 39 118 66Q124 68 120 74Q109 101 64 101T8 74Q5 67 10 65"
          fill="url(#fur)"
        />
        <path
          d="M45 23Q51 39 55 36L54 21M59 20Q65 52 70 20M76 22Q74 43 85 24"
          fill="#c56030"
          opacity=".62"
        />
        <path
          d="M14 76Q23 67 41 72Q54 74 60 61Q64 52 69 62Q75 74 86 72Q104 67 114 77Q104 101 64 101T14 76"
          fill="url(#cream)"
        />
        {[false, true].map((t) => (
          <g
            key={String(t)}
            transform={t ? "translate(128 0) scale(-1 1)" : ""}
          >
            <path d="M11 55Q36 59 11 63M11 65Q32 66 10 72" fill="#c36131" />
            <ellipse
              cx="29"
              cy="70"
              rx="9"
              ry="4"
              fill="#ff8275"
              opacity=".65"
            />
            <g className="eye">
              <ellipse
                cx="42"
                cy="57"
                rx="11"
                ry="13"
                fill="#71371d"
                opacity=".24"
              />
              <ellipse cx="42" cy="58" rx="10.5" ry="12" fill="url(#eye)" />
              <circle cx="39" cy="53" r="3.4" fill="white" />
              <circle cx="46" cy="62" r="1.6" fill="#fff7da" />
            </g>
            <path
              d="M32 42Q37 38 43 40"
              fill="none"
              stroke="#9e4b28"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M29 76L4 73M29 81L7 85"
              fill="none"
              stroke="#76442e"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </g>
        ))}
        <path
          d="M64 73Q59 82 53 75M64 73Q69 82 75 75"
          stroke="#5b342b"
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M58 68C57 64 71 64 70 68Q64 78 58 68" fill="#733837" />
      </g>
      {[31, 96].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="111" rx="15" ry="10" fill="url(#cream)" />
          <path
            d={`M${x - 5} 119v-5m9 5v-5`}
            stroke="#ca9066"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      ))}
    </svg>
  );
}
