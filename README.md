# MathBox: The Archive of Wonders — Prologue and Floors 1–3

A 3D puzzle-box math game for Grade 4. The math follows **Grade 4 Math (Revised K to 10) - 3 Terms** (1st Term through 3rd Term): place value, comparing and ordering, addition and subtraction with regrouping, number patterns, multiplication, and factors and multiples.

This branch is a preview. It is not the live GitHub Pages build until you merge it.

## Run

Any static server works. There is no build step.

```
python -m http.server 8000
```

Open `http://localhost:8000/`. Opening `index.html` from disk will not work, because browsers block ES modules there. On a phone or computer served over http(s), use Install / Add to Home Screen. The service worker then keeps the game available offline.

## How to play

The Archive is a tower of rooms. Each room shows four puzzle boxes at once. The lit box is the one you can open. Tap it to step close, drag to turn it (tilt underneath on later floors), and tap a glowing lamp.

- **Archive** (◈ n/10) opens the tower map and the Fragment Codex.
- **Bag** holds items and floor keys. Tap a slot on a box, then tap the item that fits.
- Number drums, tracks, beads, keys, order rails, and peg arrays each have a **Try it** button, except keys and gears, which submit when you tap them.
- Pip, the clockwork firefly, gives hints. A wrong answer gets one of three hints. Hints never show the answer.
- Opening the game plays the short prologue first (**Skip ▸** jumps ahead), then lands on the title screen: **Play** (or **Continue** with saved progress), **Replay Prologue**, and **Settings** (sound, reset progress). Solved boxes rest closed when you look at them again.
- Progress saves automatically. Tap ↺ twice to restart. 🔊 toggles sound.

## Floors

| Floor | Room | Boxes | Fragment |
|---|---|---|---|
| 1 | The Welcome Workshop | Greeting Dial → Apprentice Ledger → Workshop Strongbox (and its nested casket) → Curator's Casket | I · The Spark |
| 2 | The Grand Counting Room | Tally Cabinet → Counting Chest → Treasurer's Lockbox (look underneath) → Grand Abacus | II · The Tally |
| 3 | The Gear Gallery | Display Case → Cog Cabinet → Gear-Train Box (look underneath) → Gallery Orrery | III · The Cog |

Floor 4, The Division Mill, is shown on the map as coming soon. Floors 5–10 stay locked.

An older `mathbox.v0.1.save` is migrated into `mathbox.v0.2.save` and is never deleted.

## Files

`index.html`, `src/main.js`, `src/questions.js`, `src/save.js`, `src/floors.js`, `src/story.js`, `src/rooms/shell.js`, `src/style.css`, `src/vendor/three.module.js` (r160, local), `data/curriculum.json`, `manifest.webmanifest`, `sw.js`, `icons/`.

When you change files, `VERSION` in `sw.js` has to change so installed copies update.

## Testing

`npm test` runs the question generators and the save-migration fixtures.

`?debug=1` exposes `window.mbDebug` (`solveCurrent()`, `solveFloor(n)`, `gotoFloor(n)`, `tiltUnder()`, …). It does nothing without the flag. `?debug&shot=prologue`, `title`, `floor1`, `floor2`, `floor3`, or `archive` frames those screens for review (with no shot the game plays the prologue, then the title screen).
