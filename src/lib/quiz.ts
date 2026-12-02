import type { Word } from "./types";

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^\p{L}\p{N}' -]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** An example sentence with the word blanked out, or null if the word can't be found in any example. */
export function cloze(w: Word): string | null {
  const base = w.word.replace(/\s*\(.*\)$/, "");
  const stem = base.length > 3 && base.endsWith("e") ? base.slice(0, -1) : base;
  const re = new RegExp(
    `\\b(${escapeRe(base)}|${escapeRe(stem)})(s|es|d|ed|ing|r|er|est|ly)?\\b`,
    "i",
  );
  const candidates = w.examples
    .map((e) => e.replace(/^.*?\b(somebody|something|sb|sth)\b\s+(?=[A-Z‘“'"])/, "")) // drop grammar-pattern prefixes
    .filter((e) => e.split(" ").length >= 3 && re.test(e));
  if (!candidates.length) return null;
  const pick = candidates.sort((a, b) => a.length - b.length)[0];
  return pick.replace(new RegExp(re.source, "gi"), "_____");
}

/** Pick `n` distractor words from the pool, preferring the same part of speech, never with the same spelling. */
export function distractors(target: Word, pool: Word[], n = 3, need?: (w: Word) => boolean): Word[] {
  const seen = new Set([normalize(target.word)]);
  const ok = pool.filter((w) => {
    if (w.id === target.id || (need && !need(w))) return false;
    return !seen.has(normalize(w.word));
  });
  const ordered = [
    ...shuffle(ok.filter((w) => w.type === target.type)),
    ...shuffle(ok.filter((w) => w.type !== target.type)),
  ];
  const out: Word[] = [];
  for (const w of ordered) {
    const key = normalize(w.word);
    if (seen.has(key) || (need === hasVi && w.vi === target.vi)) continue;
    seen.add(key);
    out.push(w);
    if (out.length === n) break;
  }
  return out;
}

export const hasVi = (w: Word) => !!w.vi;

export type QuestionKind = "vi-to-word" | "word-to-vi" | "cloze" | "listen" | "write" | "tf";

export type Question = {
  kind: QuestionKind;
  word: Word;
  prompt: string;
  /** Multiple-choice options (labels); empty for typed answers. */
  options: string[];
  answer: string;
  /** True/false only: the meaning paired with the word (maybe wrong). */
  shown?: string;
};

export const KIND_LABEL: Record<QuestionKind, string> = {
  "vi-to-word": "Choose the English word",
  "word-to-vi": "Choose the meaning",
  cloze: "Fill in the blank",
  listen: "Listen and type",
  write: "Type the English word",
  tf: "True or false?",
};

/** Build one question of the requested style ("choice" or "written"), falling back when data is missing. */
export function makeQuestion(w: Word, pool: Word[], style: "choice" | "written"): Question {
  if (style === "written") {
    if (w.vi && Math.random() < 0.6) {
      return { kind: "write", word: w, prompt: w.vi, options: [], answer: w.word };
    }
    return { kind: "listen", word: w, prompt: "", options: [], answer: w.word };
  }

  const kinds: QuestionKind[] = [];
  if (w.vi) kinds.push("vi-to-word", "word-to-vi");
  const c = cloze(w);
  if (c) kinds.push("cloze");
  if (!kinds.length) kinds.push("vi-to-word"); // falls back to phonetics prompt below
  const kind = kinds[Math.floor(Math.random() * kinds.length)];

  if (kind === "word-to-vi") {
    const opts = shuffle([w.vi, ...distractors(w, pool, 3, hasVi).map((d) => d.vi)]);
    return { kind, word: w, prompt: w.word, options: opts, answer: w.vi };
  }
  const opts = shuffle([w.word, ...distractors(w, pool, 3).map((d) => d.word)]);
  if (kind === "cloze") return { kind, word: w, prompt: c!, options: opts, answer: w.word };
  return { kind, word: w, prompt: w.vi || w.phon.us || w.phon.uk, options: opts, answer: w.word };
}

export function makeTrueFalse(w: Word, pool: Word[]): Question {
  if (!w.vi) return makeQuestion(w, pool, "choice");
  const wrong = Math.random() < 0.5 ? distractors(w, pool, 1, hasVi)[0] : undefined;
  return {
    kind: "tf",
    word: w,
    prompt: w.word,
    shown: wrong ? wrong.vi : w.vi,
    options: ["True", "False"],
    answer: wrong ? "False" : "True",
  };
}

export function isCorrect(q: Question, given: string) {
  return normalize(given) === normalize(q.answer);
}
