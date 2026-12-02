import { Suspense } from "react";
import { HomeClient } from "@/components/HomeClient";
import { allSections, levels, searchIndex } from "@/lib/words";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10">
      <header>
        <h1 className="text-4xl font-extrabold tracking-tight">
          Oxford <span className="text-indigo-600">Flash</span>
        </h1>
        <p className="mt-2 text-slate-500">
          Flashcards for the Oxford 5000 word list. Pick a level, then a section of 50 words.
        </p>
      </header>
      <Suspense>
        <HomeClient levels={levels()} sections={allSections()} index={searchIndex()} />
      </Suspense>
    </main>
  );
}
