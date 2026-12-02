import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext", "vietnamese"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Oxford Flash — Oxford 5000 flashcards",
  description: "Quizlet-style flashcards, learn and test modes for the Oxford 5000 word list",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
        {children}
        <footer className="mt-auto px-4 py-6 text-center text-xs text-slate-400">
          Words, audio &amp; phonetics: Oxford Learner&apos;s Dictionaries · Vietnamese meanings: thichhoc-dict (CC BY-SA 4.0) &amp; Google Translate
        </footer>
      </body>
    </html>
  );
}
