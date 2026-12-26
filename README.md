# The Last Record (Ostatni rekord)

A detective game for learning SQL, available in English and Polish. A paper safety report has vanished from a city archive. In three days the council votes on reopening a bridge. The digital copy still exists, but can you trust it?

![Illustrations from the nine chapters](src/assets/chapters.png)

## How to play

Start the investigation and read the briefing. Inspect the available tables, write a query and run it with **Ctrl+Enter** or **Cmd+Enter**. Each result gives you evidence to check against interviews and other records. A card swipe tells you which card was used. Can you prove who was holding it?

The prologue and eight chapters contain 34 SQL missions, including eight side leads. Your choices affect which leads you need. In the final report, connect the evidence to your conclusions and decide what to disclose.

- **SQL Academy** introduces filtering, joins, grouping, subqueries, common table expressions and unions. Jump directly to an exercise to try it without seeing an example.
- **Laboratory** lets you experiment on a separate library database and inspect intermediate results.
- **My skills** tracks practice and suggests reviews. The evidence board and conversation archive help you revisit the story.
- **The catalogue trail** is an independent case with three queries and a verdict.

## Mission keyboard controls

Use **↑ / ↓** to select a suggestion and **Tab** to insert it. **Ctrl+Space** opens the suggestion list. Press **Escape**, then **Tab** to leave the editor. Drag the bottom edge of the editor to resize it or use **Focus mode** to hide both side panels.

## Run locally

Use Node.js 22.12 or later and npm.

```sh
git clone https://github.com/pawelhiszpanski/last_record.git
cd last_record
npm ci
npm run dev
```

Open the URL printed by Vite. Guest progress is stored in the browser. No database server or account is required.

| Command | Purpose |
| --- | --- |
| `npm test` | Check SQL tasks, branching paths, saved progress and learning tools |
| `npm run build` | Type-check and create the production site in `dist/` |
| `npm run preview` | Preview the production build locally |

## How it works

The game uses TypeScript, Vite and CodeMirror. SQLite runs inside a Web Worker through sql.js and WebAssembly. Missions compare returned values, duplicate counts and ordering where required. Different queries can solve the same case. Extra datasets help detect accidental matches. In the main story these checks are advisory.

## Optional cloud saves

1. Apply the [save migration](supabase/migrations/202611300001_game_saves.sql) to a Supabase project.
2. Enable email authentication and include `{{ .Token }}` in the Magic Link template. Configure SMTP for public use.
3. Copy `.env.example` to `.env.local`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` using the public client key. Never put a server secret in a Vite variable.
4. Restart Vite or rebuild with those variables. Sign in with the emailed code to sync progress.

[Polish documentation](README.pl.md) · [Design notes in Polish, including spoilers](PLAN.md)
