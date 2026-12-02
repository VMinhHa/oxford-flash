"use client";

import { useSyncExternalStore } from "react";
import type { Accent } from "./types";

type State = {
  mastered: number[];
  starred: number[];
  accent: Accent;
};

const KEY = "oxford-flash:v1";
const DEFAULT: State = { mastered: [], starred: [], accent: "us" };

let state: State = DEFAULT;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...DEFAULT, ...JSON.parse(raw) };
  } catch {
    // ignore corrupt storage
  }
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useStore(): State {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return state;
    },
    () => DEFAULT,
  );
}

function toggle(list: number[], id: number, on?: boolean) {
  const has = list.includes(id);
  const want = on ?? !has;
  if (want === has) return list;
  return want ? [...list, id] : list.filter((x) => x !== id);
}

export const actions = {
  setAccent: (accent: Accent) => set({ accent }),
  toggleStar: (id: number) => set({ starred: toggle(state.starred, id) }),
  setMastered: (id: number, on: boolean) => set({ mastered: toggle(state.mastered, id, on) }),
  resetMastered: (ids: number[]) => set({ mastered: state.mastered.filter((x) => !ids.includes(x)) }),
};

const noop = () => () => {};
/** False during SSR/hydration, true afterwards — gate anything that reads localStorage. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}
