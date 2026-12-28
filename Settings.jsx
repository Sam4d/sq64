import React from "react";
import { theme, previewSound } from "./sound";
import { ChevronDown, Volume2 } from "lucide-react";
export function Icon({ title, children, onClick }) {
  return (
    <button className="icon" title={title} aria-label={title} onClick={onClick}>
      {children}
    </button>
  );
}
export function Select({ children, ...props }) {
  return (
    <div className="select">
      <select {...props}>{children}</select>
      <ChevronDown size={16} />
    </div>
  );
}
export function Rating({ value, onChange, label = "Opponent rating" }) {
  return (
    <div>
      <label>
        {label}
        <strong>
          {value} <small>Elo</small>
        </strong>
      </label>
      <input
        aria-label={label}
        type="range"
        min="200"
        max="2800"
        step="50"
        value={value}
        style={{ "--percent": (value - 200) / 26 + "%" }}
        onChange={(e) => onChange(+e.target.value)}
      />
      <div className="limits">
        <span>200</span>
        <span>2800</span>
      </div>
    </div>
  );
}

export function Preferences({
  palette,
  setPalette,
  setName,
  choosePieces,
  meter,
  toggleMeter,
  coords,
  setCoords,
  depth,
  setDepth,
  lines,
  setLines,
}) {
  return (
    <>
      <label>
        Board{" "}
        <Select value={palette} onChange={(e) => setPalette(e.target.value)}>
          {["Olive", "Sage", "Slate", "Walnut"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
      </label>
      <label>
        Pieces
        <Select
          aria-label="Pieces"
          value={setName}
          onChange={(e) => choosePieces(e.target.value)}
        >
          <option value="icy_sea">Icy Sea</option>
          <option value="flat">Flat</option>
          <option value="polar">Polar</option>
          <option value="pieces">Classic</option>
        </Select>
      </label>
      <label>
        Evaluation bar in Play
        <input
          type="checkbox"
          checked={meter}
          onChange={() => toggleMeter(!meter)}
        />
      </label>
      <label>
        Coordinates
        <input
          type="checkbox"
          checked={coords}
          onChange={() => setCoords(!coords)}
        />
      </label>
      <label>
        Stockfish depth limit{" "}
        <Select value={depth} onChange={(e) => setDepth(+e.target.value)}>
          {[8, 12, 14, 16, 20, 24].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
      </label>
      <label>
        Analysis lines{" "}
        <Select value={lines} onChange={(e) => setLines(+e.target.value)}>
          {[1, 2, 3, 4].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
      </label>
      <p>
        Search stops at the depth limit or time budget. Elo settings are
        approximate.
      </p>
      <a href="https://github.com/Sam4d/sq64">Source and credits</a>
    </>
  );
}

export function SoundPreview() {
  const [clip, pick] = React.useState("move-check");
  return (
    <div className="row">
      <Select
        aria-label="Sound effect"
        value={clip}
        onChange={(e) => pick(e.target.value)}
      >
        {Object.entries(theme).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </Select>
      <button onClick={() => previewSound(clip)}>
        <Volume2 />
        Preview
      </button>
    </div>
  );
}
