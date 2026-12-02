"use client";

import { useEffect, useState } from "react";
import { play } from "@/lib/audio";
import { useStore } from "@/lib/store";
import { KIND_LABEL, type Question } from "@/lib/quiz";
import { SpeakerIcon } from "./Speaker";

/** The prompt part of a question (what the learner is asked about). */
export function Prompt({ q, autoPlay }: { q: Question; autoPlay?: boolean }) {
  const { accent } = useStore();
  const w = q.word;
  useEffect(() => {
    if (autoPlay && q.kind === "listen") play(w.audio[accent]);
  }, [autoPlay, q, w, accent]);

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{KIND_LABEL[q.kind]}</p>
      {q.kind === "listen" ? (
        <button
          type="button"
          onClick={() => play(w.audio[accent])}
          className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-500"
        >
          <SpeakerIcon className="h-5 w-5" /> Play ({accent.toUpperCase()})
        </button>
      ) : q.kind === "tf" ? (
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <p className="text-2xl font-semibold">{q.prompt}</p>
          <span className="text-slate-400">=</span>
          <p className="text-xl">{q.shown}</p>
        </div>
      ) : (
        <p className={q.kind === "cloze" ? "text-xl" : "text-2xl font-semibold"}>{q.prompt}</p>
      )}
      {q.kind !== "word-to-vi" && q.kind !== "tf" && (
        <p className="text-sm italic text-slate-500">
          {w.type}
          {q.kind === "listen" || q.kind === "write" ? "" : ` · ${w.phon[accent]}`}
        </p>
      )}
    </div>
  );
}

/** Interactive multiple-choice or typed answer. Calls onAnswer once. `result` shows feedback colours. */
export function AnswerInput({
  q,
  onAnswer,
  result,
  given,
}: {
  q: Question;
  onAnswer: (given: string) => void;
  result?: "correct" | "wrong";
  given?: string;
}) {
  // Callers remount this per question (via `key`), which resets the typed text.
  const [text, setText] = useState("");

  if (q.options.length) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {q.options.map((o, k) => {
          let tone = "border-slate-300 hover:border-indigo-400 dark:border-slate-600";
          if (result) {
            if (o === q.answer) tone = "border-emerald-500 bg-emerald-50 dark:bg-emerald-950";
            else if (o === given) tone = "border-rose-500 bg-rose-50 dark:bg-rose-950";
            else tone = "border-slate-200 opacity-60 dark:border-slate-700";
          } else if (o === given) tone = "border-indigo-500 bg-indigo-50 dark:bg-indigo-950";
          return (
            <button
              key={k}
              type="button"
              disabled={!!result}
              onClick={() => onAnswer(o)}
              className={`rounded-xl border-2 px-4 py-3 text-left font-medium transition ${tone}`}
            >
              <span className="mr-2 text-slate-400">{k + 1}</span>
              {o}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!result) onAnswer(text);
      }}
      className="flex flex-col gap-2 sm:flex-row"
    >
      <input
        autoFocus
        value={result ? given ?? text : text}
        onChange={(e) => setText(e.target.value)}
        disabled={!!result}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder="Type the English word"
        className={`flex-1 rounded-xl border-2 bg-transparent px-4 py-3 text-lg outline-none focus:border-indigo-500 ${
          result === "correct" ? "border-emerald-500" : result === "wrong" ? "border-rose-500" : "border-slate-300 dark:border-slate-600"
        }`}
      />
      {!result && (
        <>
          <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-500">
            Answer
          </button>
          <button type="button" onClick={() => onAnswer("")} className="rounded-xl px-4 py-3 text-slate-500 hover:text-slate-700">
            Don&apos;t know
          </button>
        </>
      )}
    </form>
  );
}
