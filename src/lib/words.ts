import "server-only";
import data from "@/data/words.json";
import type { SectionInfo, Word } from "./types";

export const SECTION_SIZE = 50;
export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "Other"] as const;

const words = data as Word[];

const byLevel = new Map<string, Word[]>();
for (const w of words) {
  const list = byLevel.get(w.level) ?? [];
  list.push(w);
  byLevel.set(w.level, list);
}
for (const list of byLevel.values()) {
  list.sort((a, b) => a.word.localeCompare(b.word) || a.id - b.id);
}

export function levels(): string[] {
  return LEVELS.filter((l) => byLevel.has(l));
}

export function sectionWords(level: string, index: number): Word[] {
  const list = byLevel.get(level) ?? [];
  return list.slice((index - 1) * SECTION_SIZE, index * SECTION_SIZE);
}

export function sections(level: string): SectionInfo[] {
  const list = byLevel.get(level) ?? [];
  const out: SectionInfo[] = [];
  for (let i = 0; i < list.length; i += SECTION_SIZE) {
    const chunk = list.slice(i, i + SECTION_SIZE);
    out.push({
      level,
      index: out.length + 1,
      ids: chunk.map((w) => w.id),
      first: chunk[0].word,
      last: chunk[chunk.length - 1].word,
    });
  }
  return out;
}

export function allSections(): SectionInfo[] {
  return levels().flatMap(sections);
}

/** Lightweight index for the home-page search box. */
export function searchIndex() {
  return levels().flatMap((level) =>
    (byLevel.get(level) ?? []).map((w, i) => ({
      id: w.id,
      word: w.word,
      type: w.type,
      vi: w.vi,
      level,
      section: Math.floor(i / SECTION_SIZE) + 1,
    })),
  );
}
