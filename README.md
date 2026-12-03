# Oxford Flash

Quizlet-style flashcards for the **Oxford 5000** word list (Next.js).

- **Level filter**: A1 · A2 · B1 · B2 · C1. Each level is split into **sections of 50 words** (A–Z).
- **Flashcards**: flip (Space), previous/next (← →), shuffle, star, front English ⇄ Tiếng Việt, auto-play.
  The back shows the Vietnamese meaning, part of speech, US/UK phonetics and examples.
- 🔊 **US / UK pronunciation** buttons on every card (Oxford audio).
- **Learn**: rounds of 7 questions. Multiple choice first, then written. Missed words come back.
  Progress goes from not studied → still learning → mastered.
- **Test**: True/False, multiple choice and written questions. You get a score, see what you got wrong, and can retest only the missed words.
- Filter by part of speech and search by word or Vietnamese meaning.
- Progress (mastered, starred, accent) is saved in `localStorage`.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Deploy (GitHub Pages)

`.github/workflows/deploy-pages.yml` builds a static export (`out/`) and deploys it on every push to `main`.
One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Try the export locally: `STATIC_EXPORT=1 PAGES_BASE_PATH=/oxford-flash npm run build`, then serve `out/` under `/oxford-flash/`.

## Data

| File | Description |
| --- | --- |
| `full-word.json` | Oxford 5000 source: word, type, level, phonetics, audio, examples |
| `data/vi.json` | Vietnamese meaning per entry id |
| `scripts/build-data.mjs` | Merges the two into `src/data/words.json` (runs automatically before `dev`/`build`) |
| `scripts/add_vi.py` | Regenerates `data/vi.json` from [thichhoc-dict](https://github.com/thichhoc-org/thichhoc-dict) (CC BY-SA 4.0), with Google Translate as a fallback |
| `scripts/apply_fixes.py` | Merges reviewed corrections (`{id: vi}`) into `data/vi.json` |

The Vietnamese meanings come from thichhoc-dict (CC BY-SA 4.0) and Google Translate, then went through an AI review pass.
