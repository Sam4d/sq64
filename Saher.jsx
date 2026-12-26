import React from "react";
import { Sparkles, Zap, Droplet } from "lucide-react";
import "./saher.css";

// Coordinates follow the four 320-unit cells of Saher's expression sheet.
function Face({ face }) {
  return (
    <svg className="features" viewBox="0 0 320 320" aria-hidden="true">
      {face === "unimpressed" && (
        <>
          <g
            className="blink"
            fill="#c3a6a2"
            stroke="#22141e"
            strokeWidth="5"
            strokeLinecap="round"
          >
            <path d="M86 147 Q126 151 157 144 L157 158 Q116 184 86 147" />
            <path d="M187 142 Q215 134 248 120 Q236 146 190 153 Z" />
          </g>
          <g className="speak" transform="rotate(-10 185 197)">
            <path
              d="M160 199 Q184 190 209 195 Q196 223 181 218 Q168 216 160 199"
              fill="#461d29"
              stroke="#231321"
              strokeWidth="4"
            />
            <path
              d="M174 212 Q184 204 196 209 Q186 221 174 212"
              fill="#ef8a89"
            />
          </g>
        </>
      )}
      {face === "stunned" && (
        <g className="blink" fill="#b99a96" stroke="#22141e" strokeWidth="5">
          <path d="M88 135 Q130 87 154 152 Q105 188 88 135" />
          <path d="M190 144 Q194 85 250 112 Q247 156 190 144" />
        </g>
      )}
      {face === "smug" && (
        <>
          <path
            className="glasses"
            fill="#ffefb9"
            d="M110 142 L136 138 111 172 91 164Z M214 125 L239 119 210 157 190 151Z"
          />
          <path
            className="speak"
            fill="#571c2c"
            stroke="#271520"
            strokeWidth="4"
            d="M156 193 Q192 200 219 177 Q199 226 156 193"
          />
        </>
      )}
      {face === "devastated" && (
        <g className="tears" fill="#c7edff">
          <ellipse cx="79" cy="165" rx="9" ry="18" />
          <ellipse cx="260" cy="151" rx="9" ry="19" />
        </g>
      )}
      <g className="paw">
        <path
          fill="#cdb6b5"
          stroke="#211725"
          strokeWidth="6"
          d="M16 354 L17 292 C-6 254 1 229 20 234 C15 202 43 199 48 222 C53 190 81 197 79 226 C101 205 122 230 100 258 Q112 278 90 294 L99 354Z"
        />
        <g fill="#d57879">
          <ellipse cx="22" cy="251" rx="9" ry="13" />
          <ellipse cx="35" cy="229" rx="9" ry="13" />
          <ellipse cx="63" cy="222" rx="9" ry="13" />
          <ellipse cx="92" cy="238" rx="9" ry="13" />
          <path d="M30 278Q52 222 80 266 Q92 293 60 282 Q25 301 30 278" />
        </g>
      </g>
    </svg>
  );
}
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
  const Flair = { smug: Sparkles, devastated: Droplet, stunned: Zap }[face];
  const Tag = onTap ? "button" : "span";
  return (
    <Tag
      className={"cat " + face}
      role={onTap ? undefined : "img"}
      aria-label={onTap ? "Ask Saher for a tip" : "Saher · " + face}
      title={onTap ? "Tap Saher for a tip" : undefined}
      onClick={onTap}
    >
      <span className="actor" key={face + "-" + speech}>
        <Face face={face} />
      </span>
      {Flair && <Flair fill="currentColor" />}
    </Tag>
  );
}
