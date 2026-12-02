"use client";

import { useState } from "react";
import { isCorrect, makeQuestion, makeTrueFalse, shuffle, type Question } from "@/lib/quiz";
import type { Word } from "@/lib/types";
import { AnswerInput, Prompt } from "./QuestionView";
import { Speakers } from "./Speaker";

type Kind = "tf" | "choice" | "written";
const KINDS: { key: Kind; label: string }[] = [
  { key: "tf", label: "True / False" },
  { key: "choice", label: "Multiple choice" },
  { key: "written", label: "Written" },
];

function build(words: Word[], pool: Word[], count: number, kinds: Kind[]): Question[] {
  return shuffle(words)
    .slice(0, count)
    .map((w, i) => {
      const k = kinds[i % kinds.length];
      return k === "tf" ? makeTrueFalse(w, pool) : makeQuestion(w, pool, k);
    });
}

export function Test({ words, pool = words }: { words: Word[]; pool?: Word[] }) {
  const [count, setCount] = useState(Math.min(20, words.length));
  const [kinds, setKinds] = useState<Kind[]>(["tf", "choice", "written"]);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);

  function start(source = words) {
    setQuestions(build(source, pool, Math.min(count, source.length), kinds));
    setAnswers({});
    setSubmitted(false);
    window.scrollTo({ top: 0 });
  }

  if (!questions) {
    return (
      <div className="mx-auto max-w-md space-y-6 rounded-2xl bg-white p-6 shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
        <h3 className="text-xl font-bold">Set up your test</h3>
        <label className="flex items-center justify-between gap-4">
          <span>Questions (max {words.length})</span>
          <input
            type="number"
            min={1}
            max={words.length}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(words.length, Number(e.target.value) || 1)))}
            className="w-20 rounded-lg border border-slate-300 bg-transparent px-2 py-1 text-right dark:border-slate-600"
          />
        </label>
        <div className="space-y-2">
          {KINDS.map(({ key, label }) => (
            <label key={key} className="flex items-center justify-between">
              <span>{label}</span>
              <input
                type="checkbox"
                className="h-5 w-5 accent-indigo-600"
                checked={kinds.includes(key)}
                onChange={(e) =>
                  setKinds((ks) => (e.target.checked ? [...ks, key] : ks.filter((k) => k !== key)))
                }
              />
            </label>
          ))}
        </div>
        <button
          disabled={!kinds.length}
          onClick={() => start()}
          className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-500 disabled:opacity-40"
        >
          Start test
        </button>
      </div>
    );
  }

  const answered = Object.keys(answers).length;
  const score = questions.filter((q, i) => isCorrect(q, answers[i] ?? "")).length;
  const missed = questions.filter((q, i) => !isCorrect(q, answers[i] ?? "")).map((q) => q.word);

  return (
    <div className="space-y-6">
      {submitted && (
        <div className="flex flex-wrap items-center gap-6 rounded-2xl bg-white p-6 shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
          <div
            className="grid h-24 w-24 place-items-center rounded-full text-2xl font-bold"
            style={{
              background: `conic-gradient(#10b981 ${(score / questions.length) * 360}deg, #f43f5e 0)`,
            }}
          >
            <span className="grid h-18 w-18 place-items-center rounded-full bg-white dark:bg-slate-800">
              {Math.round((score / questions.length) * 100)}%
            </span>
          </div>
          <div className="flex-1">
            <p className="text-xl font-bold">
              {score} / {questions.length} correct
            </p>
            <p className="text-slate-500">{missed.length ? `${missed.length} to review below` : "Perfect score!"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {missed.length > 0 && (
              <button onClick={() => start(missed)} className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-500">
                Retest missed
              </button>
            )}
            <button onClick={() => start()} className="rounded-xl border border-slate-300 px-4 py-2 font-semibold dark:border-slate-600">
              New test
            </button>
            <button onClick={() => setQuestions(null)} className="rounded-xl px-4 py-2 text-slate-500">
              Options
            </button>
          </div>
        </div>
      )}

      {questions.map((q, i) => {
        const given = answers[i];
        const result = submitted ? (isCorrect(q, given ?? "") ? "correct" : "wrong") : undefined;
        return (
          <div
            key={i}
            className={`space-y-5 rounded-2xl bg-white p-6 shadow ring-1 dark:bg-slate-800 ${
              result === "correct" ? "ring-emerald-400" : result === "wrong" ? "ring-rose-400" : "ring-slate-200 dark:ring-slate-700"
            }`}
          >
            <p className="text-xs text-slate-400">
              {i + 1} of {questions.length}
            </p>
            <Prompt q={q} />
            {/* Before submitting, typed answers are saved on Enter; changing an answer re-records it. */}
            <TestAnswer q={q} given={given} result={result} onAnswer={(g) => setAnswers((a) => ({ ...a, [i]: g }))} />
            {result === "wrong" && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-rose-50 p-3 dark:bg-rose-950">
                <span className="text-sm text-slate-500">Correct:</span>
                <b>{q.kind === "tf" ? `${q.answer} — ${q.word.word} = ${q.word.vi}` : q.answer}</b>
                <Speakers word={q.word} size="sm" />
              </div>
            )}
          </div>
        );
      })}

      {!submitted && (
        <div className="sticky bottom-4 flex items-center justify-between rounded-2xl bg-white/90 p-4 shadow-lg ring-1 ring-slate-200 backdrop-blur dark:bg-slate-800/90 dark:ring-slate-700">
          <span className="text-sm text-slate-500">
            {answered} / {questions.length} answered
          </span>
          <button
            onClick={() => {
              setSubmitted(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-500"
          >
            Submit test
          </button>
        </div>
      )}
    </div>
  );
}

/** Test answers stay editable until submit, so written answers are recorded on every keystroke. */
function TestAnswer({
  q,
  given,
  result,
  onAnswer,
}: {
  q: Question;
  given?: string;
  result?: "correct" | "wrong";
  onAnswer: (g: string) => void;
}) {
  if (q.options.length) return <AnswerInput q={q} onAnswer={onAnswer} result={result} given={given} />;
  return (
    <input
      value={given ?? ""}
      onChange={(e) => onAnswer(e.target.value)}
      disabled={!!result}
      autoComplete="off"
      autoCapitalize="off"
      spellCheck={false}
      placeholder="Type the English word"
      className={`w-full rounded-xl border-2 bg-transparent px-4 py-3 text-lg outline-none focus:border-indigo-500 ${
        result === "correct" ? "border-emerald-500" : result === "wrong" ? "border-rose-500" : "border-slate-300 dark:border-slate-600"
      }`}
    />
  );
}
