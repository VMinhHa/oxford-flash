import Link from "next/link";
import { notFound } from "next/navigation";
import { StudyClient } from "@/components/StudyClient";
import { LevelBadge } from "@/components/Speaker";
import { allSections, sections, sectionWords } from "@/lib/words";

// Every section is pre-rendered; unknown ones 404 (required for the static GitHub Pages export).
export const dynamicParams = false;

export function generateStaticParams() {
  return allSections().map((s) => ({ level: s.level, section: String(s.index) }));
}

export async function generateMetadata({ params }: PageProps<"/study/[level]/[section]">) {
  const { level, section } = await params;
  return { title: `${level} · Section ${section} — Oxford Flash` };
}

export default async function StudyPage({ params }: PageProps<"/study/[level]/[section]">) {
  const { level, section } = await params;
  const index = Number(section);
  const words = sectionWords(level, index);
  if (!words.length) notFound();

  const total = sections(level).length;
  const nav = "rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-slate-200 hover:ring-indigo-300 dark:ring-slate-700";

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/?level=${level}`} className="text-sm text-slate-500 hover:text-indigo-600">
          ← All sections
        </Link>
        <div className="ml-auto flex gap-2">
          {index > 1 && (
            <Link className={nav} href={`/study/${level}/${index - 1}`}>
              ‹ Section {index - 1}
            </Link>
          )}
          {index < total && (
            <Link className={nav} href={`/study/${level}/${index + 1}`}>
              Section {index + 1} ›
            </Link>
          )}
        </div>
      </div>
      <div>
        <div className="flex items-center gap-3">
          <LevelBadge level={level} />
          <h1 className="text-3xl font-bold">
            Section {index} <span className="text-slate-400">/ {total}</span>
          </h1>
        </div>
        <p className="mt-1 text-slate-500">
          {words.length} words · {words[0].word} – {words[words.length - 1].word}
        </p>
      </div>
      <StudyClient words={words} />
    </main>
  );
}
