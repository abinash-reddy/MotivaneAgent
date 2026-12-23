# Motivane

**Your life. Your budget. Your car.**

Motivane helps people in India choose a car with transparent, source-backed data, pure TypeScript scoring and cost calculations, and optional Google Gemini explanations.

- **Works without AI:** Search, filtering, ranking, comparison, EMI/ownership cost, fuel guide, saved cars, history, and the dealer checklist all work even with no Gemini API key.
- **No invented specs:** Every fact carries a provenance label (**Manufacturer**, **Public source**, **Added by you**, **Estimate**, or **Not available**). Unknown values are `null` and excluded from scoring instead of counted as zero.
- **Local-first privacy:** Saved cars, notes, comparisons, history, custom cars, and checklist progress stay in your browser via IndexedDB (behind a repository interface ready for Supabase later).

## Quick start

```bash
npm install
cp .env.example .env.local
# Add GEMINI_API_KEY to .env.local (optional)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

See `.env.example`:

```text
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.8-flash
GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite
```

Keep `GEMINI_API_KEY` strictly on the server. Never prefix it with `NEXT_PUBLIC_`.

## Scripts

- `npm run dev` — start development server
- `npm run lint` — run ESLint
- `npm run typecheck` — run TypeScript strict check
- `npm test` — run Vitest unit tests
- `npm run test:e2e` — run Playwright end-to-end tests
- `npm run build` — production build

## Data & privacy notes

- Reference catalogue currently includes **12 real Indian variants** across hatchback, sedan, compact SUV, SUV, MPV, and luxury, with sources and check dates recorded in `src/data/cars.ts`.
- Prices are ex-showroom reference figures. Always confirm the written on-road price with an authorised dealer.
- AI routes include a basic in-memory per-IP rate limit. On serverless hosting (such as Vercel), in-memory limits reset across cold starts and provide only partial protection.
- Text sent to AI features is forwarded to Google Gemini via server routes; Google may use free-tier content to improve its products.

## Deploying to Vercel

1. Push the repository to GitHub.
2. Import the project in Vercel (free tier).
3. Add `GEMINI_API_KEY`, `GEMINI_MODEL`, and `GEMINI_FALLBACK_MODEL` in **Project Settings → Environment Variables**.
4. Deploy.
