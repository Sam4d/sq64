// Original Polar set. Rounded crowns, beveled bases and blue reflected light.
import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync("public/polar", { recursive: true });
const forms = {
  P: "M38 43A15 15 0 1 1 62 43L67 48Q70 53 63 56Q64 69 75 77L73 82H27L25 77Q36 69 37 56Q30 53 33 48Z",
  R: "M19 14H32V25H43V14H57V25H68V14H81V38L71 46H68L71 70L78 78V82H22V78L29 70L32 46H29L19 38Z",
  B: "M43 21A8 8 0 1 1 57 21Q87 41 65 55L70 60Q71 65 64 66Q68 73 80 79L76 84H24L20 79Q32 73 36 66Q29 65 30 60L35 55Q13 41 43 21Z",
  N: "M20 82Q20 70 33 60Q47 49 46 39L32 52L26 62L15 59L12 49L26 31L30 23L27 11L43 17L57 10L56 18Q81 24 81 57L84 82Z",
  Q: "M14 28L32 44L31 20L44 40L50 14L57 40L70 20L68 44L86 28L71 61L68 68L78 80L74 84H26L22 80L32 68L29 61Z",
  K: "M46 7H54V14H62V22H54V31Q67 22 79 32Q94 47 69 64L70 71L78 80V84H22V80L30 71L31 64Q6 47 21 32Q33 22 46 31V22H38V14H46Z",
};
const detail = {
  P: "M37 55Q50 52 63 55",
  R: "M21 37H79M32 46H68M30 70H70",
  B: "M35 55Q50 51 65 55M36 66Q50 63 64 66M59 26L45 42",
  N: "M46 39L49 34M41 25L36 29M17 50L21 48M56 19Q73 33 68 51Q65 65 49 75",
  Q: "M29 60Q50 53 71 60M32 68Q50 63 68 68",
  K: "M50 30V55M31 64Q50 57 69 64M30 71Q50 65 70 71",
};
for (const color of ["w", "b"])
  for (const [p, d] of Object.entries(forms)) {
    const white = color === "w",
      ink = "#101b30",
      accent = white ? "#273951" : "#aec9e7";
    const colors = white
      ? ["#acf0ff", "#fff", "#f8fbff", "#aec6e2", "#7894b8"]
      : ["#5c789c", "#394e6c", "#22334b", "#14223a", "#0a1326"];
    const base = p === "P" ? 25 : p === "N" ? 18 : 20;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
 <defs>
 <linearGradient id="f" x2="1" y2=".38">${colors.map((c, i) => '<stop offset="' + [0, 0.19, 0.52, 0.85, 1][i] + '" stop-color="' + c + '"/>').join("")}</linearGradient>
 <clipPath id="shape"><path d="${d}"/></clipPath></defs>
 <g stroke="${ink}" stroke-width="4.5" fill="url(#f)" stroke-linejoin="round" stroke-linecap="round">
 <path d="${d}"/>
 <path clip-path="url(#shape)" transform="translate(3 3)" d="${d}" fill="none" stroke="${white ? "#fff" : "#88aeca"}" opacity=".82" stroke-width="2.5"/>
 <path d="${detail[p]}" stroke="${accent}" stroke-width="${white ? 3.8 : 3.1}" fill="none"/>
 ${
   p === "Q"
     ? [
         [14, 27],
         [30, 19],
         [50, 13],
         [70, 19],
         [86, 27],
       ]
         .map(
           ([x, y]) =>
             '<circle cx="' +
             x +
             '" cy="' +
             y +
             '" r="5.2" stroke-width="3.3"/>',
         )
         .join("")
     : ""
 }
 <path d="M${base} 80 Q50 77 ${100 - base} 80 L${106 - base} 89 Q${107 - base} 93 ${102 - base} 93 H${base - 2} Q${base - 7} 93 ${base - 6} 89 Z"/>
 <path d="M${base + 3} 84H${95 - base}" stroke-width="2.3" stroke="${white ? "#fff" : "#8298b7"}"/>
 </g></svg>`;
    writeFileSync("public/polar/" + color + p + ".svg", svg);
  }
