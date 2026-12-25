import React from "react";
// Layered silver tabby. The eyelids, brows, whiskers and jaw react independently.
export default function Saher({ mood }) {
  const uid = React.useId().replace(/[^a-z0-9]/gi, "");
  const paint = (k) => "url(#" + uid + k + ")";
  const face = ["Victory", "Brilliant", "Solved"].includes(mood)
    ? "cool"
    : ["Blunder", "Defeat"].includes(mood)
      ? "tears"
      : ["Mistake", "Miss"].includes(mood)
        ? "gasp"
        : ["Best", "Great", "Excellent"].includes(mood)
          ? "smirk"
          : "side";
  const tears = face === "tears",
    shocked = face === "gasp",
    wide = tears || shocked;
  return (
    <svg
      key={face}
      className={"cat " + face}
      viewBox="0 0 128 128"
      role="img"
      aria-label={"Saher · " + face}
    >
      <defs>
        {Object.entries({
          fur: ["#fcf7ed", "#b3b4bf", "#52546a"],
          bib: ["#fffdf3", "#e5ded3", "#958e92"],
          ear: ["#ffbaa8", "#bf7777", "#623f50"],
          iris: ["#fff483", "#fdb347", "#84501c"],
          collar: ["#ffce8d", "#ee723e", "#953729"],
          tear: ["#fff", "#96ddff", "#4998d4"],
        }).map(([k, c]) => (
          <radialGradient key={k} id={uid + k} cx=".43" cy=".34" r=".7">
            <stop stopColor={c[0]} />
            <stop offset=".69" stopColor={c[1]} />
            <stop offset="1" stopColor={c[2]} />
          </radialGradient>
        ))}
      </defs>
      <path d="M23 122Q19 99 48 86H83Q109 97 107 122Z" fill={paint("fur")} />
      <path
        d="M28 95Q63 116 99 94L94 111Q68 125 33 110Z"
        fill={paint("collar")}
      />
      <circle cx="65" cy="114" r="9" fill={paint("iris")} />
      <path d="M60 116h10m-5 0v6" stroke="#59312a" strokeWidth="3" />
      <g className="head">
        {[0, 1].map((i) => (
          <g key={i} transform={i ? "translate(128 0) scale(-1 1)" : ""}>
            <g className="ear">
              <path d="M13 60L7 12Q6 4 16 8L56 30Z" fill={paint("fur")} />
              <path d="M17 50L13 16L41 33Z" fill={paint("ear")} />
            </g>
          </g>
        ))}
        <path
          d="M12 51Q25 19 64 21Q105 19 116 50L123 46L119 64L126 68L117 80L123 81Q110 101 91 102L94 106Q62 115 32 105L37 102Q18 100 5 81L11 80L2 68L10 64L5 47Z"
          fill={paint("fur")}
        />
        <path
          d="M38 25L53 40L48 23L56 22L64 42L72 21L80 22L77 39L92 26Q67 15 38 25"
          fill="#4e5062"
        />
        <path
          d="M14 80Q31 66 47 70L64 55L79 70Q98 66 114 80Q98 107 64 106Q28 106 14 80"
          fill={paint("bib")}
        />
        {[0, 1].map((i) => (
          <g key={i} transform={i ? "translate(128 0) scale(-1 1)" : ""}>
            <path d="M9 52L24 63L10 60M6 68L24 71L10 75" fill="#545462" />
            <g className="eye">
              <ellipse
                cx="39"
                cy="57"
                rx="17"
                ry={wide ? 17 : 13}
                fill="#28212c"
              />
              <ellipse
                cx="39"
                cy="57"
                rx="15"
                ry={wide ? 15 : 11}
                fill={paint("iris")}
              />
              <ellipse
                cx={wide ? 39 : i ? 32 : 45}
                cy="57"
                rx={tears ? 13 : shocked ? 5 : 6}
                ry={wide ? 15 : 11}
                fill="#1b1821"
              />
              <circle
                cx={wide ? 34 : i ? 29 : 42}
                cy="53"
                r={tears ? 5 : 2.7}
                fill="white"
              />
              {!wide && (
                <path
                  d={i ? "M20 39H57V58L20 50Z" : "M20 41H56V55L20 57Z"}
                  fill="#b7b6bd"
                />
              )}
              <path
                d={
                  wide
                    ? "M22 48Q37 31 54 46"
                    : i
                      ? "M21 50L56 58"
                      : "M20 57L56 55"
                }
                fill="none"
                stroke="#332735"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>
            <path
              d={
                tears
                  ? "M27 37L50 32"
                  : i
                    ? "M21 38L52 46"
                    : "M23 42Q37 31 51 40"
              }
              fill="none"
              stroke="#444051"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {tears && (
              <path
                className="tear"
                d="M24 63Q37 72 52 64Q39 74 34 90Q27 96 26 85Z"
                fill={paint("tear")}
              />
            )}
            <path
              d="M37 78L2 74M37 84L4 91M38 89L15 101"
              stroke="#443948"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </g>
        ))}
        <path d="M54 72Q64 68 74 72Q73 77 64 81Q56 78 54 72" fill="#754550" />
        <path d="M59 73L65 72" stroke="#eaa2a0" strokeWidth="2" />
        {shocked ? (
          <ellipse
            className="jaw"
            cx="64"
            cy="91"
            rx="10"
            ry="11"
            fill="#38212b"
          />
        ) : (
          <path
            d={
              face === "smirk" || face === "cool"
                ? "M46 89Q60 94 64 83Q75 96 92 78"
                : "M45 92Q61 88 64 81Q70 89 85 92"
            }
            fill="none"
            stroke="#3c2831"
            strokeWidth="4"
            strokeLinecap="round"
          />
        )}
        {face === "cool" && (
          <g className="glasses">
            <path
              d="M12 44H116L108 69H99V75H78L68 59H60L50 75H29V69H20Z"
              fill="#12121b"
            />
            <path
              d="M25 49l15 15m-5-15l9 9m36-9l15 15m-5-15l9 9"
              stroke="white"
              strokeWidth="4"
            />
          </g>
        )}
      </g>
    </svg>
  );
}
