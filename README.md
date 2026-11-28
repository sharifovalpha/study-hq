# Study HQ

A personal study app: materials library, plan (free time, deadlines, goals),
study/test logging, stats, a monthly player card and simulated rivals.

## Run it locally

```bash
npm install      # once: downloads the libraries the app uses
npm run dev      # starts the app at http://localhost:5173
npm test         # runs the scoring/rival tests
npm run build    # makes the installable production version in dist/
```

## Where things live

| Folder | What's inside |
| --- | --- |
| `src/types.ts` | The data model: every kind of thing the app stores |
| `src/lib/scoring.ts` | Player card maths (RES / MAS / CON / DDL) |
| `src/lib/rivals.ts` | The rival simulation |
| `src/store/` | Saving and loading data (browser now, Supabase next) |
| `src/views/` | One file per screen |

## Status

- v1 screens: done.
- Cloud sync via Supabase: login, data in `app_state`, files in the private `materials` bucket. Works offline and syncs when back online.
- Hosted on GitHub Pages; every push to main redeploys automatically.
