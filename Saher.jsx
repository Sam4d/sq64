import React, { useState, useEffect } from "react";
import { Sparkles, Zap, Droplet } from "lucide-react";
const media =
  typeof window !== "undefined"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
export default function Saher({ mood, speech, onTap }) {
  const [talk, speak] = useState(false),
    [still, freeze] = useState(
      media?.matches || navigator.connection?.saveData,
    );
  useEffect(() => {
    const change = () =>
      freeze(media.matches || navigator.connection?.saveData);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (still || !speech) return;
    speak(true);
    const timer = setTimeout(() => speak(false), 2100);
    return () => clearTimeout(timer);
  }, [speech, still]);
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
  const pose = face === "unimpressed" && talk ? "talk" : face;
  const Flair = { smug: Sparkles, devastated: Droplet, stunned: Zap }[face];
  const Tag = onTap ? "button" : "span";
  return (
    <Tag
      className={"cat model " + face}
      role={onTap ? undefined : "img"}
      aria-label={onTap ? "Ask Saher for a tip" : "Saher · " + face}
      title={onTap ? "Tap Saher for a tip" : undefined}
      onClick={onTap}
    >
      <img
        onError={() => freeze(true)}
        alt=""
        draggable="false"
        className="rendered"
        src={still ? "/saher/still.webp" : "/saher/" + pose + ".webp"}
      />
      {Flair && <Flair fill="currentColor" />}
    </Tag>
  );
}
