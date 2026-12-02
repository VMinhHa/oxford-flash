"use client";

import { useMemo, useState } from "react";
import type { Word } from "@/lib/types";
import { Flashcards } from "./Flashcards";
import { Learn } from "./Learn";
import { Test } from "./Test";
import { LevelBadge, Speakers } from "./Speaker";
import { useHydrated, useStore } from "@/lib/store";

const MODES = [
  { key: "cards", label: "Flashcards", icon: "🗂️" },
  { key: "learn", label: "Learn", icon: "🧠" },
  { key: "test", label: "Test", icon: "📝" },
] as const;
type Mode = (typeof MODES)[number]["key"];

export function StudyClient({ words }: { words: Word[] }) {
  const [mode, setMode] = useState<Mode>("cards");
  const [type, setType] = useState("all");
  const { mastered, starred } = useStore();
  // Progress lives in localStorage, so study modes render only on the client.
  const mounted = useHydrated();


  const types = useMemo(() => {
    const counts = new Map<string, number>();
    words.forEach((w) => counts.set(w.type, (counts.get(w.type) ?? 0) + 1));
    return [...counts].sort((a, b) => b[1] - a[1]);
  }, [words]);
  const filtered = type === "all" ? words : words.filter((w) => w.type === type);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {MODES.map((m) => (
          <button
            key={m.key}
            onClick={() => setMode(m.key)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition ${
              mode === m.key
                ? "bg-indigo-600 text-white shadow"
                : "bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-indigo-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
            }`}
          >
            <span>{m.icon}</span>
            {m.label}
          </button>
        ))}
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="ml-auto rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-800"
          aria-label="Part of speech"
        >
          <option value="all">All types ({words.length})</option>
          {types.map(([t, n]) => (
            <option key={t} value={t}>
              {t} ({n})
            </option>
          ))}
        </select>
      </div>

      {!mounted ? (
        <div className="h-[22rem] animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ) : (
        <div key={`${mode}-${type}`}>
          {mode === "cards" && <Flashcards words={filtered} />}
          {mode === "learn" && <Learn words={filtered} pool={words} />}
          {mode === "test" && <Test words={filtered} pool={words} />}
        </div>
      )}

      <section className="pt-6">
        <h3 className="mb-3 text-lg font-bold">Terms in this set ({filtered.length})</h3>
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 dark:divide-slate-700 dark:bg-slate-800 dark:ring-slate-700">
          {filtered.map((w) => (
            <li key={w.id} className="grid gap-2 p-4 sm:grid-cols-[1fr_1.4fr_auto] sm:items-center">
              <div>
                <span className="font-semibold">{w.word}</span>
                {mounted && starred.includes(w.id) && <span className="ml-1 text-amber-400">★</span>}
                {mounted && mastered.includes(w.id) && <span className="ml-1 text-xs text-emerald-600">✓</span>}
                <div className="text-xs text-slate-500">
                  <i>{w.type}</i> · <span className="font-mono">{w.phon.us}</span>
                </div>
              </div>
              <div className="text-slate-700 dark:text-slate-300">{w.vi}</div>
              <div className="flex items-center gap-2">
                <LevelBadge level={w.level} />
                <Speakers word={w} size="sm" />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
