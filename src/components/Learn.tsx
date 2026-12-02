"use client";

import { useEffect, useMemo, useState } from "react";
import { actions, useStore } from "@/lib/store";
import { isCorrect, makeQuestion, shuffle, type Question } from "@/lib/quiz";
import type { Word } from "@/lib/types";
import { AnswerInput, Prompt } from "./QuestionView";
import { Speakers } from "./Speaker";

const ROUND_SIZE = 7;
// 0 = not studied, 1 = familiar (got multiple choice right), 2 = mastered (got written right)
type Progress = Record<number, 0 | 1 | 2>;

function buildRound(words: Word[], pool: Word[], p: Progress): Question[] {
  const remaining = words.filter((w) => p[w.id] < 2);
  // Familiar cards first (finish what was started), then new ones.
  const pick = [
    ...shuffle(remaining.filter((w) => p[w.id] === 1)),
    ...shuffle(remaining.filter((w) => p[w.id] === 0)),
  ].slice(0, ROUND_SIZE);
  return shuffle(pick).map((w) => makeQuestion(w, pool, p[w.id] === 1 ? "written" : "choice"));
}

/** `pool` supplies wrong answers; it can be wider than the words being studied. */
export function Learn({ words, pool = words }: { words: Word[]; pool?: Word[] }) {
  const { mastered } = useStore();
  const [progress, setProgress] = useState<Progress>(() =>
    Object.fromEntries(words.map((w) => [w.id, mastered.includes(w.id) ? 2 : 0])),
  );
  const [round, setRound] = useState<Question[]>(() => buildRound(words, pool, progress));
  const [pos, setPos] = useState(0);
  const [given, setGiven] = useState<string | undefined>();
  const [roundDone, setRoundDone] = useState(false);
  const [roundStats, setRoundStats] = useState({ right: 0, wrong: 0 });

  const counts = useMemo(() => {
    const v = Object.values(progress);
    return { fresh: v.filter((x) => x === 0).length, familiar: v.filter((x) => x === 1).length, mastered: v.filter((x) => x === 2).length };
  }, [progress]);

  function startRound(p: Progress = progress) {
    setRound(buildRound(words, pool, p));
    setPos(0);
    setGiven(undefined);
    setRoundDone(false);
    setRoundStats({ right: 0, wrong: 0 });
  }

  const q = round[pos];
  const result = given === undefined || !q ? undefined : isCorrect(q, given) ? "correct" : "wrong";

  function answer(g: string) {
    if (!q) return;
    setGiven(g);
    const ok = isCorrect(q, g);
    const cur = progress[q.word.id];
    const next = (ok ? Math.min(cur + 1, 2) : Math.max(cur - 1, 0)) as 0 | 1 | 2;
    setProgress((p) => ({ ...p, [q.word.id]: next }));
    setRoundStats((s) => (ok ? { ...s, right: s.right + 1 } : { ...s, wrong: s.wrong + 1 }));
    if (next === 2) actions.setMastered(q.word.id, true);
    if (ok) setTimeout(() => advance(), 900);
  }

  function advance() {
    setGiven(undefined);
    if (pos + 1 >= round.length) setRoundDone(true);
    else setPos(pos + 1);
  }

  function reset() {
    actions.resetMastered(words.map((w) => w.id));
    const p: Progress = Object.fromEntries(words.map((w) => [w.id, 0]));
    setProgress(p);
    startRound(p);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (result === "wrong" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        advance();
      } else if (!result && q?.options.length && /^[1-4]$/.test(e.key)) {
        answer(q.options[Number(e.key) - 1]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const total = words.length;
  const bar = (
    <div className="space-y-2">
      <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        <div className="bg-emerald-500 transition-all" style={{ width: `${(counts.mastered / total) * 100}%` }} />
        <div className="bg-amber-400 transition-all" style={{ width: `${(counts.familiar / total) * 100}%` }} />
      </div>
      <div className="flex gap-4 text-xs text-slate-500">
        <span><b className="text-slate-700 dark:text-slate-200">{counts.fresh}</b> not studied</span>
        <span><b className="text-amber-600">{counts.familiar}</b> still learning</span>
        <span><b className="text-emerald-600">{counts.mastered}</b> mastered</span>
      </div>
    </div>
  );

  if (counts.mastered === total) {
    return (
      <div className="space-y-6">
        {bar}
        <div className="rounded-2xl bg-white p-10 text-center shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
          <p className="text-5xl">🎉</p>
          <h3 className="mt-3 text-2xl font-bold">You&apos;ve mastered all {total} words!</h3>
          <button onClick={reset} className="mt-6 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-500">
            Restart Learn
          </button>
        </div>
      </div>
    );
  }

  if (roundDone || !q) {
    return (
      <div className="space-y-6">
        {bar}
        <div className="rounded-2xl bg-white p-10 text-center shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
          <h3 className="text-2xl font-bold">Round complete</h3>
          <p className="mt-2 text-slate-500">
            {roundStats.right} correct · {roundStats.wrong} incorrect
          </p>
          <button onClick={() => startRound()} className="mt-6 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-500">
            Continue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {bar}
      <div className="space-y-6 rounded-2xl bg-white p-6 shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
        <div className="flex justify-between text-xs text-slate-400">
          <span>Question {pos + 1} / {round.length}</span>
          <span>{progress[q.word.id] === 1 ? "Written" : "Multiple choice"}</span>
        </div>
        <Prompt q={q} autoPlay />
        <AnswerInput key={pos} q={q} onAnswer={answer} result={result} given={given} />
        {result && (
          <div className={`rounded-xl p-4 ${result === "correct" ? "bg-emerald-50 dark:bg-emerald-950" : "bg-rose-50 dark:bg-rose-950"}`}>
            <p className={`font-semibold ${result === "correct" ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}`}>
              {result === "correct" ? "Nice work!" : "Not quite — study this one:"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className="text-xl font-bold">{q.word.word}</span>
              <span className="text-slate-600 dark:text-slate-300">{q.word.vi}</span>
              <span className="font-mono text-sm text-slate-500">{q.word.phon.us}</span>
              <Speakers word={q.word} size="sm" />
            </div>
            {result === "wrong" && (
              <button onClick={advance} className="mt-4 rounded-xl bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-500">
                Continue <span className="text-indigo-200">(Enter)</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
