import React from "react";

// Original two-tone navigation illustrations share a 32-unit grid.
const paths = {
  Play: (
    <>
      <path fill="#76ac46" d="M4 29v-4l4-4h16l4 4v4z" />
      <path fill="#97ca55" d="M8 22c0-3 4-4 4-8A7 7 0 1 1 20 14c0 4 4 5 4 8z" />
      <path fill="none" stroke="#d5f785" d="M13 9q0-3 3-3m-6 16h11" />
    </>
  ),
  Puzzles: (
    <g transform="rotate(-12 16 16)">
      <path
        fill="#f49d35"
        d="M4 6h8a4 4 0 1 1 8 0h7v8c-6-2-6 9 0 7v7h-8c2-6-9-6-7 0H4v-8c6 2 6-8 0-6z"
      />
      <path stroke="#ffdb81" fill="none" d="M7 10h6m3-6h1" />
    </g>
  ),
  Coach: (
    <>
      <path
        fill="#55acd8"
        d="M4 14 3 4l9 5q4-1 8 0l9-5-1 11q6 13-12 14Q-1 28 4 14"
      />
      <path
        d="M4 14h24M8 15h6v5H8zm10 0h6v5h-6z"
        fill="#e5f7ff"
        stroke="#1c414f"
      />
      <path d="m14 23 2 1 2-1" fill="none" stroke="#1c414f" />
    </>
  ),
  Courses: (
    <>
      <path fill="#9f80e1" d="M2 6q7-2 14 2 7-4 14-2v21q-7-1-14 2-7-3-14-2z" />
      <path fill="#f9eed7" d="M5 3q6-1 11 3 5-4 11-3v20q-6-1-11 2-5-3-11-2z" />
      <path d="M16 7v17M8 10l4 1m8 0 4-1M8 15l4 1m8 0 4-1" stroke="#b29871" />
    </>
  ),
  Games: (
    <>
      <path fill="#eec15f" d="M4 5h24v9Q28 25 16 25T4 14z" />
      <path d="M10 29h12M16 24v4" stroke="#ffdc89" strokeWidth="3" />
      <path d="M16 8v7l4 2" fill="none" stroke="#6f4514" />
    </>
  ),
};
export function ClubIcon({ name }) {
  return (
    <svg
      className="clubIcon"
      aria-hidden="true"
      viewBox="0 0 32 32"
      width="28"
      height="28"
      stroke="none"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
