# Trivia🎯 (TriviaDart)

<div align="center">

![TriviaDart](/src/assets/triviadart.png)<br>

<a href="https://triviadart.com" target="_blank"><img src="public/pwa.svg" height="45" alt="Installable PWA"></a><br>

[![Netlify Status](https://api.netlify.com/api/v1/badges/6cb91f4b-93fe-4ac1-b7e0-417c39c7a2c4/deploy-status)](https://app.netlify.com/sites/triviadart/deploys)

</div>

---

A fast, customizable trivia PWA powered by [The Trivia API (v2)](https://the-trivia-api.com/), [Open Trivia DB](https://opentdb.com/), and an optional self-hosted Supabase backend.

**Works out of the box with zero configuration** — no `.env` file, API keys, or Supabase account required.

### Highlights

- Batched question prefetching + OpenTDB session tokens for instant next questions
- Session score & streak tracking with keyboard shortcuts (`1`–`4` to answer, `N` / `Enter` for next)
- 35 live-preview DaisyUI theme swatches, font previews, and adjustable font sizing
- Accessible native dialogs & installable PWA

---

## Quick Start

Requires **Node.js 22.12+ or 24+**.

```bash
git clone https://github.com/tpbnick/Trivia-Dart.git
cd Trivia-Dart
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Script | Description |
| --- | --- |
| `npm run dev` | Start dev server on port 3000 |
| `npm run build` | Typecheck and build production bundle to `dist/` |
| `npm run check` | Run Biome lint & format checks (`check:fix` to auto-fix) |
| `npm test` | Run unit & component tests with Vitest |

---

## Deploying

### Static Hosting (Netlify / Vercel / Cloudflare Pages)

No environment variables are needed for public trivia sources:

- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Node version:** `24` (pre-configured in `netlify.toml` and `.nvmrc`)

### Docker

```bash
docker compose up --build
```

App is served via Nginx on [http://localhost:3000](http://localhost:3000).

---

<details>
<summary><strong>Optional: Connect Your Own Supabase Backend (TriviaDart Source)</strong></summary>

By default (`VITE_ENABLE_TRIVIADART=false`), Supabase is excluded from the build completely. To enable your own Supabase trivia table:

1. Copy `.env.example` to `.env` (or add these in your hosting dashboard):

   ```env
   VITE_ENABLE_TRIVIADART=true
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_APIKEY=your-publishable-or-anon-key
   ```

2. Create a `questions` table (you can import `trivia.csv` from this repo):

   | Column | Type | Example |
   | --- | --- | --- |
   | `id` | `int4` | `1` |
   | `category` | `text` | `"science-technology"` |
   | `question` | `text` | `"What does HTTP stand for?"` |
   | `answer` | `text` | `"HyperText Transfer Protocol"` |
   | `incorrect_answers` | `text[]` | `["Wrong 1", "Wrong 2", "Wrong 3"]` |

3. Create the `get_random_question` RPC function in Supabase SQL Editor:

   ```sql
   create or replace function get_random_question(input_category text default '')
   returns setof questions
   language sql
   volatile
   as $$
     select *
     from questions
     where input_category = '' or category = input_category
     order by random()
     limit 1;
   $$;
   ```

</details>

---

## Tech Stack & Credits

- **Stack:** React 19 · Vite 8 · TypeScript · Tailwind CSS v4 · DaisyUI v5 · Lucide · Sonner · Biome · Vitest · VitePWA
- **Licenses:** OpenTriviaDB & The Trivia API questions are [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). `trivia.csv` is from [OpenTriviaQA](https://github.com/uberspot/OpenTriviaQA) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
