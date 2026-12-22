<div align="center">

<img src="public/icon.svg" width="96" alt="">

# Vice Missions

**Your habits, as an open-world mission list.**

Do the yoga. Hear nothing explode. Get paid in imaginary money.

<img src="docs/map.webp" alt="The mission list beside a city map, with the Hip Job mission open and a pink route leading to it">

</div>

## Mission passed

Pick a mission, set it as your destination, tick off the objectives, press `C`. Respect not included.

<img src="docs/mission-passed.gif" alt="Ticking off three yoga objectives, then a Mission passed banner paying $100 for a 12 day streak">

## Pick your line of work

| On the map | In real life | For example |
| --- | --- | --- |
| **Story, main** | The routines that matter most, in chapters | *Sun Salutation*, 14 mornings |
| **Story, optional** | Nice to have | *Lie Low*: ten minutes flat on the floor |
| **Robberies** | Side money, entirely legal | *The Subscription Heist*: cancel the one you forgot |
| **Activities** | Sports and movement | *Beach Run*: no car, no chase |
| **Exploration** | Learning | *Learn 10 Spanish Words* |

A new game starts empty, with three starter packs to choose from. Each loads with one button and
is on offer until you have a mission in that category:

- **Yoga** (Story): seven missions, including *Hip Job*, which is a stretching routine and not a felony.
- **Gym** (Activities): *Heavy Lifting*, *Leg Day* and *Beat Your Record*.
- **German** (Exploration): ten words a day, up to ordering a coffee and staying in German.

## The city

<table>
  <tr>
    <td width="50%"><img src="docs/night.webp" alt="The map in dark blue at night"><br><b>Night falls.</b> The map follows your clock: day, dusk, night.</td>
    <td width="50%"><img src="docs/progress.webp" alt="Picture cards for Stats, Robberies, Activities and Exploration"><br><b>Progress.</b> One card for each side of your criminal wellness empire.</td>
  </tr>
  <tr>
    <td><img src="docs/stats.webp" alt="Stats: story completion, missions finished, times passed, days played"><br><b>Stats.</b> Streaks, earnings and story completion, to one needless decimal.</td>
    <td><img src="docs/recap.webp" alt="Story recap with a picture for each mission in chapter 1"><br><b>Story recap.</b> Every mission by chapter, with its own artwork.</td>
  </tr>
</table>

### Pocket edition

It works on a phone, which is where the mat is.

<p align="center">
  <img src="docs/phone-list.webp" width="31%" alt="Mission list on a phone">
  <img src="docs/phone-mission.webp" width="31%" alt="An open mission on a phone">
  <img src="docs/phone-stats.webp" width="31%" alt="Stats on a phone">
</p>

## Cheat codes

They only save you mouse clicks. You still have to do the yoga.

| Key | Does |
| --- | --- |
| `Q` `E` | Switch screens |
| Arrows | Move around |
| `C` | Complete the mission, or undo it |
| `D` | Set or remove your destination |
| `X` | Edit |
| `N` | New mission |
| `Esc` | Back |

## House rules

- A mission is a **one-off**, **daily**, or done **N times a week**.
- "Finish after" ends a repeating mission after that many passes. Leave it empty for a habit with no end.
- Objectives on repeating missions reset every day. Completing a mission ticks all of them.
- Daily streaks count days; weekly streaks count weeks that met the target. Weeks start on Monday.
- **Wanted level:** five wrong passwords and you lie low for a minute.

## Start a new game

You need Node 22 or newer.

```bash
git clone https://github.com/mohapakram/vice-missions.git
cd vice-missions
cp .env.example .env   # then fill in both values
npm install
npm run dev            # http://localhost:5173
```

Run the tests with `npm test`.

## Move into a safehouse

To run it on a server, with Docker:

```bash
docker compose up -d --build
```

The app listens on `127.0.0.1:3000` (set `HOST_PORT` in `.env` to change it). Put a reverse
proxy with HTTPS in front: in production the sign-in cookie is only sent over HTTPS. The
proxy must pass `X-Forwarded-For`, which the wrong-password limit uses to tell visitors apart.

**Save your game.** This stops the app first, so everything is flushed to one file:

```bash
docker compose stop && docker compose cp app:/data/missions.db ./missions-backup.db && docker compose start
```

## The crew

React and Vite in front, Express behind, one SQLite file holding the loot.

- `server/progress.js`: streak and "is it done" rules, no I/O
- `server/store.js`: every database read and write
- `server/app.js`: routes. Each one answers with the full state, so the client never merges updates
- `server/auth.js`: one password, a signed cookie, a limit on wrong guesses
- `src/components/MapScreen.jsx`: the mission list
- `src/components/Art.jsx`, `src/lib/world.js`: artwork and map shapes
- `src/lib/missions.js`: categories (its first comment says how to add one)

---

<sub>A personal fan project. The layout follows the map and Progress screens of GTA VI; all artwork is
original SVG. Not affiliated with or endorsed by Rockstar Games. The progress in the screenshots is
demo data. Nobody is that flexible.</sub>
