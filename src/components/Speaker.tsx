"use client";

import { play } from "@/lib/audio";
import type { Accent, Word } from "@/lib/types";

export function SpeakerIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className} aria-hidden>
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
    </svg>
  );
}

/** US + UK pronunciation buttons. Clicks don't bubble so they work on top of a flippable card. */
export function Speakers({ word, size = "md" }: { word: Word; size?: "sm" | "md" }) {
  const cls =
    size === "sm"
      ? "gap-1 px-2 py-1 text-xs"
      : "gap-1.5 px-3 py-1.5 text-sm";
  return (
    <div className="flex gap-2">
      {(["us", "uk"] as Accent[]).map((a) => (
        <button
          key={a}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            play(word.audio[a]);
          }}
          className={`inline-flex items-center rounded-full border border-slate-300 bg-white font-semibold text-slate-700 hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 ${cls}`}
          title={`Play ${a.toUpperCase()} pronunciation`}
        >
          <SpeakerIcon />
          {a.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export const LEVEL_COLOR: Record<string, string> = {
  A1: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
  A2: "bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-200",
  B1: "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200",
  B2: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200",
  C1: "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/50 dark:text-fuchsia-200",
  Other: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
};

export function LevelBadge({ level }: { level: string }) {
  return (
    <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${LEVEL_COLOR[level] ?? LEVEL_COLOR.Other}`}>
      {level}
    </span>
  );
}
