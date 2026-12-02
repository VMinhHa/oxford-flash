"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { actions, useStore } from "@/lib/store";
import { play } from "@/lib/audio";
import { shuffle } from "@/lib/quiz";
import type { Word } from "@/lib/types";
import { LevelBadge, Speakers } from "./Speaker";

export function Flashcards({ words }: { words: Word[] }) {
  const { starred, mastered, accent } = useStore();
  const [order, setOrder] = useState(words);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [front, setFront] = useState<"word" | "vi">("word");
  const [autoPlay, setAutoPlay] = useState(false);
  const [starOnly, setStarOnly] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [delay, setDelay] = useState(3);

  const deck = starOnly ? order.filter((w) => starred.includes(w.id)) : order;
  const idx = Math.min(i, Math.max(deck.length - 1, 0));
  const card = deck[idx];

  const go = useCallback(
    (d: number) => {
      setFlipped(false);
      setI((x) => Math.min(Math.max(x + d, 0), deck.length - 1));
    },
    [deck.length],
  );

  useEffect(() => {
    if (autoPlay && !playing && card && front === "word") play(card.audio[accent]);
  }, [autoPlay, playing, card, accent, front]);

  // Latest values for the auto-play timer, so unrelated re-renders (accent, stars…) don't restart it.
  const live = useRef({ card, accent, last: idx >= deck.length - 1 });
  useEffect(() => {
    live.current = { card, accent, last: idx >= deck.length - 1 };
  });

  // Auto play: speak → wait → flip → wait → next card. Any manual flip/navigation restarts the current step.
  const cardId = card?.id;
  useEffect(() => {
    if (!playing || cardId === undefined) return;
    const { card: c, accent: a } = live.current;
    const englishShown = front === "word" ? !flipped : flipped;
    if (englishShown && c) play(c.audio[a]);
    const t = setTimeout(() => {
      if (!flipped) setFlipped(true);
      else if (!live.current.last) {
        setFlipped(false);
        setI((x) => x + 1);
      } else setPlaying(false);
    }, delay * 1000);
    return () => clearTimeout(t);
  }, [playing, cardId, flipped, delay, front]);

  function togglePlay() {
    if (!playing && idx >= deck.length - 1 && flipped) {
      // Finished the deck last time: start over.
      setI(0);
      setFlipped(false);
    }
    setPlaying((p) => !p);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea,select")) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " || e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key.toLowerCase() === "s" && card) play(card.audio[accent]);
      else if (e.key.toLowerCase() === "p") togglePlay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const toggleBtn = (on: boolean) =>
    `rounded-full px-3 py-1.5 text-sm font-medium border ${
      on
        ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200"
        : "border-slate-300 text-slate-600 hover:border-slate-400 dark:border-slate-600 dark:text-slate-300"
    }`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <button className={toggleBtn(front === "vi")} onClick={() => { setFront(front === "word" ? "vi" : "word"); setFlipped(false); }}>
          Front: {front === "word" ? "English" : "Tiếng Việt"}
        </button>
        <button className={toggleBtn(false)} onClick={() => { setOrder(shuffle(words)); setI(0); setFlipped(false); }}>
          Shuffle
        </button>
        <button className={toggleBtn(false)} onClick={() => { setOrder(words); setI(0); setFlipped(false); }}>
          A → Z
        </button>
        <button className={toggleBtn(starOnly)} onClick={() => { setStarOnly(!starOnly); setI(0); setFlipped(false); }}>
          ★ Starred only
        </button>
        <button className={toggleBtn(autoPlay)} onClick={() => setAutoPlay(!autoPlay)}>
          Speak on next
        </button>
        <div className="ml-auto flex items-center gap-1 text-sm">
          <span className="text-slate-500">Accent:</span>
          {(["us", "uk"] as const).map((a) => (
            <button key={a} className={toggleBtn(accent === a)} onClick={() => actions.setAccent(a)}>
              {a.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {!card ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-500">
          No cards. Star some words first.
        </p>
      ) : (
        <>
          <div className="[perspective:1400px]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setFlipped((f) => !f)}
              className={`relative h-[22rem] w-full cursor-pointer transition-transform duration-500 [transform-style:preserve-3d] ${flipped ? "[transform:rotateX(180deg)]" : ""}`}
            >
              <Face>
                <CardTop card={card} starred={starred.includes(card.id)} mastered={mastered.includes(card.id)} />
                {front === "word" ? <FrontWord card={card} /> : <ViSide card={card} large />}
              </Face>
              <Face back>
                <CardTop card={card} starred={starred.includes(card.id)} mastered={mastered.includes(card.id)} />
                {front === "word" ? <BackDetails card={card} /> : <FrontWord card={card} withDetails />}
              </Face>
            </div>
          </div>

          {playing && (
            <div className="-mt-3 h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              {/* Re-keyed every step so the countdown restarts. */}
              <div
                key={`${idx}-${flipped}`}
                className="h-full bg-amber-400"
                style={{ animation: `countdown ${delay}s linear forwards` }}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-6">
            <button onClick={() => go(-1)} disabled={idx === 0} className="nav-btn" aria-label="Previous">
              ←
            </button>
            <span className="min-w-20 text-center font-semibold tabular-nums">
              {idx + 1} / {deck.length}
            </span>
            <button onClick={() => go(1)} disabled={idx >= deck.length - 1} className="nav-btn" aria-label="Next">
              →
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={togglePlay}
                className={`flex h-12 items-center gap-2 rounded-full px-5 font-semibold shadow ${
                  playing ? "bg-amber-400 text-slate-900 hover:bg-amber-300" : "bg-indigo-600 text-white hover:bg-indigo-500"
                }`}
                aria-label={playing ? "Pause auto play" : "Start auto play"}
              >
                {playing ? "❚❚ Pause" : "▶ Auto play"}
              </button>
              <select
                value={delay}
                onChange={(e) => setDelay(Number(e.target.value))}
                className="h-12 rounded-full border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-800"
                aria-label="Delay between steps"
                title="Delay between speaking, flipping and the next card"
              >
                {[1.5, 2, 3, 4, 5, 8].map((d) => (
                  <option key={d} value={d}>
                    {d}s
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div className="h-full bg-indigo-500 transition-all" style={{ width: `${((idx + 1) / deck.length) * 100}%` }} />
          </div>
          <p className="text-center text-xs text-slate-500">
            Space: flip · ← →: previous / next · S: speak · P: auto play
          </p>
        </>
      )}
    </div>
  );
}

function Face({ children, back }: { children: React.ReactNode; back?: boolean }) {
  return (
    <div
      className={`absolute inset-0 flex flex-col rounded-2xl bg-white p-6 shadow-lg ring-1 ring-slate-200 [backface-visibility:hidden] dark:bg-slate-800 dark:ring-slate-700 ${back ? "[transform:rotateX(180deg)]" : ""}`}
    >
      {children}
    </div>
  );
}

function CardTop({ card, starred, mastered }: { card: Word; starred: boolean; mastered: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <LevelBadge level={card.level} />
        <span className="text-sm italic text-slate-500">{card.type}</span>
        {mastered && <span className="text-xs font-semibold text-emerald-600">✓ mastered</span>}
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          actions.toggleStar(card.id);
        }}
        className={`text-2xl leading-none ${starred ? "text-amber-400" : "text-slate-300 hover:text-amber-300"}`}
        aria-label="Star"
      >
        ★
      </button>
    </div>
  );
}

function FrontWord({ card, withDetails }: { card: Word; withDetails?: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <h2 className="text-4xl font-bold sm:text-5xl">{card.word}</h2>
      <Speakers word={card} />
      {withDetails && (
        <p className="font-mono text-slate-500">
          US {card.phon.us} · UK {card.phon.uk}
        </p>
      )}
    </div>
  );
}

function ViSide({ card, large }: { card: Word; large?: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <p className={large ? "text-3xl font-semibold" : "text-2xl font-semibold"}>
        {card.vi || <span className="text-slate-400">(chưa có nghĩa)</span>}
      </p>
      {large && <p className="mt-2 text-sm italic text-slate-500">{card.type}</p>}
    </div>
  );
}

function BackDetails({ card }: { card: Word }) {
  return (
    <div className="flex flex-1 flex-col justify-center gap-3 overflow-hidden text-center">
      <p className="text-3xl font-semibold text-indigo-700 dark:text-indigo-300">
        {card.vi || <span className="text-base text-slate-400">(chưa có nghĩa tiếng Việt)</span>}
      </p>
      <p className="text-sm">
        <span className="italic text-slate-500">{card.type}</span>
      </p>
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 font-mono text-slate-600 dark:text-slate-300">
        <span>🇺🇸 {card.phon.us}</span>
        <span>🇬🇧 {card.phon.uk}</span>
      </div>
      <div className="flex justify-center">
        <Speakers word={card} size="sm" />
      </div>
      {card.examples.length > 0 && (
        <ul className="mx-auto max-w-xl space-y-1 text-left text-sm text-slate-600 dark:text-slate-300">
          {card.examples.slice(0, 2).map((e, k) => (
            <li key={k} className="line-clamp-2">• {e}</li>
          ))}
        </ul>
      )}
      {card.href && (
        <a
          href={card.href}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-xs text-indigo-500 hover:underline"
        >
          View on Oxford ↗
        </a>
      )}
    </div>
  );
}
