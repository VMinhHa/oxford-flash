export type Accent = "us" | "uk";

export type Word = {
  id: number;
  word: string;
  type: string;
  level: string;
  phon: Record<Accent, string>;
  audio: Record<Accent, string>;
  examples: string[];
  vi: string;
  href: string;
};

export type SectionInfo = {
  level: string;
  index: number; // 1-based
  ids: number[];
  first: string;
  last: string;
};
