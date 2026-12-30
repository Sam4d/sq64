import React, { useState } from "react";
import { read } from "./rules";
import { Share2 } from "lucide-react";
export function Share({ game, task }) {
  const [note, set] = useState("");
  const link =
    location.origin +
    location.pathname +
    (task?.id && !task.personal
      ? "?puzzle=" + encodeURIComponent(task.id) + "#puzzles"
      : "?fen=" + encodeURIComponent(game.fen()) + "#coach");
  return (
    <>
      <button
        className="shareAction"
        onClick={async () => {
          try {
            if (navigator.share)
              await navigator.share({ url: link, title: "rooked" });
            else {
              await navigator.clipboard.writeText(link);
              set("Link copied");
            }
          } catch (e) {
            if (e.name !== "AbortError") set(link);
          }
        }}
      >
        <Share2 />
        Share {task?.id && !task.personal ? "puzzle" : "position"}
      </button>
      {note && <small style={{ overflowWrap: "anywhere" }}>{note}</small>}
    </>
  );
}
export function Charts({ report }) {
  const charts = [
    [
      "Puzzle rating",
      read("ratingLog", [])
        .map((s) => Number(s.split(":")[1]))
        .filter(Number.isFinite),
    ],
    ...["Accuracy %", ...report.rows.map((r) => r[0])].map((name, i) => [
      name,
      report.series.map((a) => a[i]),
    ]),
  ];
  return (
    <details>
      <summary>Progress charts</summary>
      <p>Last 30 results, oldest first. Weaknesses are counts per game.</p>
      {charts.map(([name, all]) => {
        const values = all.slice(-30),
          lo = Math.min(...values),
          span = Math.max(1, Math.max(...values) - lo);
        return (
          <div key={name} className="trendLine">
            <b>{name}</b>
            <small>
              {values.length
                ? values[0] + " → " + values.at(-1)
                : "No results yet"}
            </small>
            {values.length > 1 && (
              <svg
                viewBox="0 0 300 52"
                role="img"
                aria-label={name + " " + values.join(", ")}
              >
                <polyline
                  points={values
                    .map((v, i) =>
                      [
                        4 + (i * 292) / (values.length - 1),
                        47 - 42 * (v - lo),
                      ].join(","),
                    )
                    .join(" ")}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </div>
        );
      })}
    </details>
  );
}
export function Storage() {
  const [note, set] = useState("");
  return (
    <>
      <button
        onClick={async () => {
          set("Downloading engines and puzzles…");
          try {
            const worker = (await navigator.serviceWorker.ready).active;
            const c = new MessageChannel();
            c.port1.onmessage = (e) =>
              set(
                e.data
                  ? "Offline pack ready"
                  : "Download failed. Check storage and try again.",
              );
            worker.postMessage("offline", [c.port2]);
          } catch {
            set("Offline storage unavailable");
          }
        }}
      >
        Download offline pack · 38 MB
      </button>
      <small>{note}</small>
    </>
  );
}
