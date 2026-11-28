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

- v1 screens: done. Data is stored in this browser only.
- Next: Supabase (cloud storage, sync between laptop and phone), then hosting.
