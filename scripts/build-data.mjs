// Builds the compact word list the app imports: src/data/words.json
// Input: full-word.json (Oxford 5000) + optional data/vi.json ({ "<id>": "nghĩa" })
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

const raw = JSON.parse(readFileSync("full-word.json", "utf8"));
const vi = existsSync("data/vi.json") ? JSON.parse(readFileSync("data/vi.json", "utf8")) : {};

const words = raw.map(({ id, value: v }) => ({
  id,
  word: v.word.trim(),
  type: v.type?.trim() || "",
  level: v.level?.trim() || "Other",
  phon: { us: v.phonetics?.us || "", uk: v.phonetics?.uk || "" },
  audio: { us: v.us?.mp3 || "", uk: v.uk?.mp3 || "" },
  examples: (v.examples || []).map((e) => e.trim()).filter(Boolean).slice(0, 4),
  vi: vi[id] || "",
  href: v.href || "",
}));

mkdirSync("src/data", { recursive: true });
writeFileSync("src/data/words.json", JSON.stringify(words));
const withVi = words.filter((w) => w.vi).length;
console.log(`wrote ${words.length} words (${withVi} with Vietnamese meaning)`);
