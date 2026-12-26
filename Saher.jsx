import React from "react";
import { Sparkles, Zap, Droplet } from "lucide-react";

export default function Saher({ mood }) {
  const face = ["Victory", "Brilliant", "Great", "Best", "Solved"].includes(
    mood,
  )
    ? "smug"
    : ["Defeat", "Blunder"].includes(mood)
      ? "devastated"
      : ["Mistake", "Miss", "Inaccuracy"].includes(mood)
        ? "stunned"
        : "unimpressed";
  const Flair = { smug: Sparkles, devastated: Droplet, stunned: Zap }[face];
  return (
    <span
      className={"cat " + face}
      role="img"
      aria-label={"Saher · " + face}
      key={face}
    >
      {Flair && <Flair fill="currentColor" />}
    </span>
  );
}
