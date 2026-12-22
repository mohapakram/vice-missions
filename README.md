<div align="center">

<img src="public/icon.svg" width="96" alt="">

# Vice Missions

**Yoga, gym and German, run like the mission list of an open-world game.**

Do the yoga. Lift the thing. Learn the word. Get paid in imaginary money.

<img src="docs/map.webp" alt="Today's yoga, gym and German missions beside a city map, with Sun Salutation open">

</div>

## Mission passed

Pick a mission, set it as your destination, tick off the objectives, press `C`. Respect not included.

<img src="docs/mission-passed.gif" alt="Ticking off three yoga objectives, then a Mission passed banner paying $100 for a 12 day streak">

## Pick your line of work

| On the map | In real life | For example |
| --- | --- | --- |
| **Story** | The routines that matter most, in chapters | *Sun Salutation*: yoga, every day |
| **Activities** | Sports and movement | *Heavy Lifting*: the gym, 3 times a week |
| **Exploration** | Learning | *Zehn Wörter*: ten German words, every day |
| **Robberies** | Side money, entirely legal | Yours to plan |

Story also has an **Optional** list for the nice-to-haves, such as *Lie Low*: ten minutes flat on the floor.

### Yoga

<img src="docs/yoga.webp" alt="Story missions with Sun Salutation open, on day 12">

*Sun Salutation* repeats every day and finishes after 14 mornings, at $100 each. Its pack has seven
missions, including *Hip Job*, which is a stretching routine and not a felony.

### Gym

<img src="docs/gym.webp" alt="Activities missions at dusk with Heavy Lifting open, one of three visits done this week">

*Heavy Lifting* needs three visits a week, on whichever days suit you, and finishes after 24. Also in
the pack: *Leg Day* and *Beat Your Record*.

### German

<img src="docs/german.webp" alt="Exploration missions at night with Zehn Wörter open, on day 10">

*Zehn Wörter* means "ten words". Thirty days of that is 300. Also in the pack: *Der, Die, Das*,
*Listen In* and *Einen Kaffee, Bitte*, where you order a coffee and stay in German.

A new game starts empty. Each of these packs loads with one button, and is on offer until you have a
mission in its category.

## A week with all three

| Mission | Mon | Tue | Wed | Thu | Fri | Sat | Sun | Earned |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | --: |
| *Sun Salutation* | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | $700 |
| *Heavy Lifting* | ✅ | | ✅ | | ✅ | | | $450 |
| *Zehn Wörter* | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | $560 |

That is $1,710 for the week, none of it spendable.

## The city

The map follows your clock: day, dusk, night. The rest of the empire is under Progress.

<img src="docs/progress.webp" alt="Picture cards for Stats, Robberies, Activities and Exploration">

<table>
  <tr>
    <td width="50%"><img src="docs/stats.webp" alt="Streaks: Sun Salutation 11 days, Heavy Lifting 3 weeks, Zehn Wörter 9 days"><br><b>Stats.</b> Streaks, earnings and story completion.</td>
    <td width="50%"><img src="docs/recap.webp" alt="Exploration recap with two pictures unlocked and two locked"><br><b>Recaps.</b> Each mission's picture unlocks the first time you pass it.</td>
  </tr>
</table>

### Pocket edition

It works on a phone, so it can come to the mat, the gym and the café.

<p align="center">
  <img src="docs/phone-list.webp" width="31%" alt="Today's missions on a phone">
  <img src="docs/phone-mission.webp" width="31%" alt="Heavy Lifting open on a phone">
  <img src="docs/phone-stats.webp" width="31%" alt="Streaks on a phone">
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
