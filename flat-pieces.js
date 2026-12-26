// Flat two-ink interpretation of the supplied chessboard, on an 80-unit grid.
import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync("public/flat", { recursive: true });
for (const side of ["w", "b"]) {
  const white = side === "w",
    body = white ? "#fffce4" : "#18181e",
    edge = white ? "#121211" : "#18181e",
    detail = white ? edge : "#e2e1ca";
  const path = (d, fill = body, stroke = edge, w = 2.1) =>
    '<path d="' +
    d +
    '" fill="' +
    fill +
    '" stroke="' +
    stroke +
    '" stroke-width="' +
    w +
    '"/>';
  const line = (d, w = 2.2) => path(d, "none", detail, w);
  const dot = (cx, cy, r, color = body) =>
    '<circle cx="' +
    cx +
    '" cy="' +
    cy +
    '" r="' +
    r +
    '" fill="' +
    color +
    '" stroke="' +
    edge +
    '" stroke-width="2"/>';
  const shapes = {
    P: path(
      "M22 71 Q23 49 34 44 C27 39 29 29 36 26 A7.3 7.3 0 1 1 44 26 C51 29 53 39 46 44 Q57 49 58 71Z",
    ),
    R:
      path(
        "M16 11H26V17H35V11H45V17H54V11H64V24L54 32V54L61 61V65H67V73H13V65H19V61L26 54V32L16 24Z",
      ) + line("M16 24H64M26 32H54M26 54H54M20 61H60M19 65H61"),
    N:
      path(
        "M12 46L21 32L25 22L23 8L32 14L35 8L40 15C63 16 69 40 69 72H24Q32 60 36 47L25 54L22 58L15 57L10 53Z",
      ) +
      line("M41 16Q62 23 57 71M38 38L36 47", 2.8) +
      line("M28 26L25 29M16 48L14 50", 2.6),
    B:
      path(
        "M11 66Q20 61 27 64Q36 68 37 57H43Q44 68 53 64Q60 61 69 66L65 73Q59 69 54 71Q45 74 40 69Q35 74 26 71Q21 69 15 73Z",
      ) +
      path(
        "M38 16Q13 34 26 48L29 52L27 58Q40 55 53 58L51 52L54 48Q67 34 42 16Z",
      ) +
      dot(40, 12, 4.6) +
      line("M40 29V42M34 35H46M27 49Q40 46 53 49M29 53Q40 50 51 53"),
    Q:
      path(
        "M10 26L28 42L23 17L35 39L40 12L45 39L57 17L52 42L70 26L58 55L60 68Q40 75 20 68L22 55Z",
      ) +
      [
        [10, 26],
        [23, 17],
        [40, 12],
        [57, 17],
        [70, 26],
      ]
        .map(([x, y]) => dot(x, y, 4.6))
        .join("") +
      line("M22 55Q40 47 58 55M22 61Q40 54 58 61M21 67Q40 60 59 67", 2.6),
    K:
      path("M40 7V19M35 12H45", "none", edge, 3) +
      path("M40 42C39 32 27 24 40 18C53 24 41 32 40 42Z") +
      path(
        "M40 41C36 16 6 20 6 39Q6 49 20 56L21 68Q40 75 59 68L60 56Q74 49 74 39C74 20 44 16 40 41Z",
      ) +
      line("M20 56Q40 49 60 56M21 62Q40 55 59 62M40 41V52") +
      (white
        ? ""
        : line("M19 51C-6 32 27 14 37 47M61 51C86 32 53 14 43 47", 1.9)),
  };
  for (const [p, art] of Object.entries(shapes))
    writeFileSync(
      "public/flat/" + side + p + ".svg",
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" stroke-linejoin="round" stroke-linecap="round">' +
        art +
        "</svg>",
    );
}
