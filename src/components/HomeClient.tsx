"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useHydrated, useStore } from "@/lib/store";
import { normalize } from "@/lib/quiz";
import type { SectionInfo } from "@/lib/types";
import { LEVEL_COLOR, LevelBadge } from "./Speaker";

type IndexEntry = { id: number; word: string; type: string; vi: string; level: string; section: number };

export function HomeClient({
  levels,
  sections,
  index,
}: {
  levels: string[];
  sections: SectionInfo[];
  index: IndexEntry[];
}) {
  const params = useSearchParams();
  const router = useRouter();
  const level = params.get("level") ?? "all";
  const { mastered } = useStore();
  const mounted = useHydrated();
  const [query, setQuery] = useState("");

  const masteredSet = useMemo(() => new Set(mastered), [mastered]);
  const shown = levels.filter((l) => level === "all" || l === level);

  const results = useMemo(() => {
    const q = normalize(query);
    if (q.length < 2) return [];
    return index
      .filter((e) => normalize(e.word).startsWith(q) || normalize(e.vi).includes(q))
      .sort((a, b) => Number(!normalize(a.word).startsWith(q)) - Number(!normalize(b.word).startsWith(q)) || a.word.length - b.word.length)
      .slice(0, 12);
  }, [query, index]);

  const chip = (on: boolean) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition ${
      on ? "bg-indigo-600 text-white shadow" : "bg-white ring-1 ring-slate-200 hover:ring-indigo-300 dark:bg-slate-800 dark:ring-slate-700"
    }`;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-medium text-slate-500">Level:</span>
        <button className={chip(level === "all")} onClick={() => router.replace("/", { scroll: false })}>
          All
        </button>
        {levels.map((l) => (
          <button key={l} className={chip(level === l)} onClick={() => router.replace(`/?level=${l}`, { scroll: false })}>
            {l}
          </button>
        ))}
        <div className="relative ml-auto w-full sm:w-72">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a word or nghĩa…"
            className="w-full rounded-full border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-800"
          />
          {results.length > 0 && (
            <ul className="absolute right-0 z-10 mt-2 w-full overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
              {results.map((r) => (
                <li key={r.id}>
                  <Link href={`/study/${r.level}/${r.section}`} className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-700">
                    <LevelBadge level={r.level} />
                    <span className="font-semibold">{r.word}</span>
                    <span className="truncate text-xs text-slate-500">
                      {r.type} · {r.vi}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {shown.map((l) => {
        const list = sections.filter((s) => s.level === l);
        const ids = list.flatMap((s) => s.ids);
        const done = mounted ? ids.filter((id) => masteredSet.has(id)).length : 0;
        return (
          <section key={l} className="space-y-4">
            <div className="flex items-baseline gap-3">
              <h2 className="text-2xl font-bold">{l === "Other" ? "Unlevelled" : l}</h2>
              <span className="text-sm text-slate-500">
                {ids.length} words · {list.length} sections · {done} mastered
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {list.map((s) => {
                const m = mounted ? s.ids.filter((id) => masteredSet.has(id)).length : 0;
                const pct = (m / s.ids.length) * 100;
                return (
                  <Link
                    key={s.index}
                    href={`/study/${l}/${s.index}`}
                    className="group rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-indigo-300 dark:bg-slate-800 dark:ring-slate-700"
                  >
                    <div className="flex items-center justify-between">
                      <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${LEVEL_COLOR[l]}`}>{l}</span>
                      <span className="text-xs text-slate-400">{s.ids.length} terms</span>
                    </div>
                    <p className="mt-3 font-bold group-hover:text-indigo-600">Section {s.index}</p>
                    <p className="truncate text-sm text-slate-500">
                      {s.first} – {s.last}
                    </p>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                      <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-1 text-right text-[11px] text-slate-400">{m} mastered</p>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
