# Vice Missions

Habits and routines as an open-world mission list. The layout follows the map Index and
Progress screens of GTA VI. All artwork is original SVG; this is a personal fan project
and is not affiliated with Rockstar Games.

## How it works

| In the app | In real life |
| --- | --- |
| Story, main | The routines that matter most, grouped in chapters |
| Story, optional | Nice to have |
| Robberies | Side money |
| Activities | Sports and movement |
| Exploration | Learning |

- A mission is a **one-off**, **daily**, or done **N times a week**.
- "Finish after" ends a repeating mission after that many passes. Leave it empty for a habit with no end.
- Objectives reset every day. Completing a mission ticks all of them.
- Daily streaks count days; weekly streaks count weeks that met the target. Weeks start on Monday.
- "Set destination" marks the one mission you are focused on and draws a route to it.

Keys: `Q` `E` switch screens, arrows move, `C` complete, `D` destination, `X` edit, `N` new.

## Run it locally

```bash
cp .env.example .env   # then fill in both values
npm install
npm run dev            # http://localhost:5173
npm test
```

## Run it in production

```bash
docker compose up -d --build
```

The app listens on `127.0.0.1:3000` (set `HOST_PORT` in `.env` to change it). Put a reverse
proxy with HTTPS in front: in production the sign-in cookie is only sent over HTTPS. The
proxy must pass `X-Forwarded-For`, which the wrong-password limit uses to tell visitors apart.

Back up the database (stopping first flushes everything to one file):

```bash
docker compose stop && docker compose cp app:/data/missions.db ./missions-backup.db && docker compose start
```

## Code map

- `server/progress.js`: streak and "is it done" rules, no I/O
- `server/store.js`: every database read and write
- `server/app.js`: routes. Each one answers with the full state, so the client never merges updates
- `server/auth.js`: one password, a signed cookie, a limit on wrong guesses
- `src/components/MapScreen.jsx`: the mission list
- `src/components/Art.jsx`, `src/lib/world.js`: artwork and map shapes
- `src/lib/missions.js`: categories (its first comment says how to add one)
