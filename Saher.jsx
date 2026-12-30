import React, { useId } from "react";

// Hand-traced planes in the original 320px expression cells. Neck and
// shoulders overlap so the head can turn without opening a seam.
const poses = {
  unimpressed: {
    x: 0,
    y: 0,
    head: "M3 138Q24 151 53 119L23 138 41 108 79 78 33 88 8 76 31 79 19 20 89 43 126 -4 194 6 198 31 213 21 224 35 285 -5 298 -4 296 81 304 95 300 108 279 103 271 134 317 155 291 162 262 202 232 228 227 278 151 263 143 234 84 217 68 241 55 273 37 231 40 209 21 240 20 188 0 201 34 158 5 167 33 152Z",
    scarf:
      "M0 316L30 278 69 265 80 241Q102 231 207 260L232 260 235 234 265 244 267 272 295 262 323 280 324 325H0Z",
    fringe:
      "M151 19Q110 39 90 82L107 59Q52 132 3 138L26 146 6 165 36 155 0 200 86 144 116 112 101 131 141 62Z",
  },
  stunned: {
    x: -320,
    y: 0,
    head: "M0 123L29 115 18 20 90 26 135 -5 194 7 201 27 225 37 301 -3 304 79 310 105 301 119 284 109 270 147 321 173 286 174 246 214 230 226 217 282 153 267 140 232 83 200 49 223 69 188 41 201 49 171 9 212 21 152 0 170 21 133Z",
    scarf:
      "M0 314L37 279 80 265 79 240 112 235 189 270 208 276 226 244 262 249 260 272 289 264 327 285 325 325H0Z",
    fringe: "M137 14L84 49 28 83 0 121 36 109 4 137 59 125 106 82Z",
  },
  smug: {
    x: 0,
    y: -320,
    head: "M0 90L37 88 20 23 93 36 135 -6 199 10 204 33 224 24 299 -1 305 79 312 113 287 116 277 150 317 174 280 191 229 226 219 281 153 271 142 234 101 216 38 242 53 205 0 225 27 178 0 153 30 96Z",
    scarf:
      "M-3 320L23 278 75 266 83 239 117 238 210 276 220 253 232 240 252 241 270 250 262 270 297 267 324 291 324 325H0Z",
    fringe:
      "M134 16L94 36 59 91 3 75 27 92 1 94 39 103 0 145 68 119 93 91 71 117Z",
  },
  devastated: {
    x: -320,
    y: -320,
    head: "M2 128L31 100 7 93 24 91 10 60 78 55 125 5 180 -3 208 31 230 38 309 18 300 92 313 120 303 131 278 116 319 180 284 175 313 209 251 167 252 200 248 211 240 212 236 204 234 205 226 296 149 257 148 233 115 198 115 213 109 222 102 221 98 214 100 189 65 176 12 223 38 166 0 189 20 148 1 162 34 129Z",
    scarf:
      "M0 320L45 278 74 270 79 249 109 245 160 258 235 290 253 270 273 273 282 290 321 299 325 326H0Z",
    fringe: "M144 5L75 53 40 85 8 92 37 100 3 130 38 123 4 158 82 116Z",
  },
};

function Expression({ face }) {
  if (face === "smug")
    return (
      <>
        <path
          className="lens"
          fill="#fff6d1"
          d="M91 145L112 141 88 169 82 156Z M186 134L211 126 184 160 171 152Z"
        />
        <path
          className="spark"
          fill="#fff4ac"
          d="M49 145L55 177 83 182 55 186 50 217 45 187 19 181 45 177Z"
        />
        <path
          className="voice"

          fill="#551a2a"
          stroke="#22131c"
          strokeWidth="4"
          d="M157 193Q188 206 218 180Q205 218 179 205Z"
        />
      </>
    );
  if (face === "devastated")
    return (
      <g fill="#d7faff">
        <path className="drop" d="M108 177Q124 205 108 206Q93 205 108 177" />
        <path
          className="drop late"
          d="M247 154Q265 186 247 187Q232 184 247 154"
        />
      </g>
    );
  const surprised = face === "stunned";
  return (
    <>
      <g
        className="lids"
        fill="#c8adab"
        stroke="#1c121d"
        strokeWidth="5"
        strokeLinejoin="round"
      >
        <path
          d={
            surprised
              ? "M87 125Q120 86 153 151Q101 186 87 125Z"
              : "M85 149Q129 153 156 145L156 159Q112 185 85 149Z"
          }
        />
        <path
          d={
            surprised
              ? "M189 141Q193 83 249 111Q246 161 189 141Z"
              : "M188 141Q217 133 248 120Q231 149 190 153Z"
          }
        />
      </g>
      {surprised ? (
        <path className="gasp" fill="#f49683" d="M165 217Q177 195 196 213Z" />
      ) : (
        <g transform="rotate(-10 185 197)">
          <g className="voice">
            <path
              fill="#441826"
              stroke="#21131b"
              strokeWidth="4"
              d="M161 198Q185 188 208 195Q187 233 161 198Z"
            />
            <path fill="#eb8180" d="M174 210Q184 204 196 207Q186 217 174 210" />
          </g>
        </g>
      )}
    </>
  );
}

const Portrait = React.memo(function Portrait({ face, speech }) {
  const id = useId();
  const pose = poses[face];
  const plane = (name) => (
    <g clipPath={"url(#" + id + name + ")"}>
      <image
        href="/saher-anime.webp"
        x={pose.x}
        y={pose.y}
        width="640"
        height="640"
      />
    </g>
  );
  return (
    <svg className="rendered" viewBox="0 0 320 320" aria-hidden="true">
      <defs>
        {["head", "scarf", "fringe"].map((name) => (
          <clipPath key={name} id={id + name}>
            <path d={pose[name]} />
          </clipPath>
        ))}
      </defs>
      <path fill="#101626" d="M0 0H320V320H0Z" />
      <g className="rays" fill="currentColor">
        <path d="M-60 105L272 -28 12 97 256 7 -50 169ZM-70 290L326 57 391 96 146 188 387 116 390 186 8 321 159 241Z" />
        <path
          fill="#fff4d8"
          d="M-28 199L148 92 -21 183ZM172 234L379 131 364 151ZM305 270L417 218 161 307Z"
        />
      </g>
      <g className="portraitPose" key={face}>
        <g className="nod" key={speech}>
          <g className="headPlane">
            {plane("head")}
            <g className="fringe">{plane("fringe")}</g>
            <Expression face={face} />
            {face === "unimpressed" && (
              <path
                fill="none"
                stroke="#ffead4"
                strokeWidth="1.8"
                opacity=".76"
                d="M213 177Q263 153 319 169M218 181Q271 176 315 197M217 186Q274 193 309 226M129 191Q64 204 12 248M134 197Q70 218 33 263"
              />
            )}
          </g>
        </g>
        <g className="shoulders">{plane("scarf")}</g>
        <path
          className="slash"
          fill="#ffefbf"
          d="M-70 259L407 -12 245 104 422 32 -60 296 71 198Z"
        />
      </g>
    </svg>
  );
});
export default function Saher({ mood, speech, onTap }) {
  const face = [
    "Victory",
    "Brilliant",
    "Great",
    "Best",
    "Solved",
    "Pet",
  ].includes(mood)
    ? "smug"
    : ["Defeat", "Blunder"].includes(mood)
      ? "devastated"
      : ["Mistake", "Miss", "Inaccuracy"].includes(mood)
        ? "stunned"
        : "unimpressed";
  const Tag = onTap ? "button" : "span";
  return (
    <Tag
      className={"cat model " + face}
      role={onTap ? undefined : "img"}
      aria-label={onTap ? "Ask Saher for a tip" : "Saher · " + face}
      title={onTap ? "Tap Saher for a tip" : undefined}
      onClick={onTap}
    >
      <Portrait
        face={face}
        speech={String(speech ?? "").replace(/\d+%/g, "%")}
      />
    </Tag>
  );
}
