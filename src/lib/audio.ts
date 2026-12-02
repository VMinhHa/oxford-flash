"use client";

let current: HTMLAudioElement | null = null;

export function play(url: string) {
  if (!url) return;
  current?.pause();
  current = new Audio(url);
  current.play().catch(() => {});
}
