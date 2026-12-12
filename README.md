# MathBox: The Archive of Wonders — Floor 1 (Phase A)

A 3D puzzle-box math game for Grade 4 (DepEd MATATAG, Q1 Number & Algebra), in the spirit of *The Box / The Room*.
Floor 1 is **The Welcome Workshop**: four linked boxes about place value, addition, rounding, and expanded form.

This branch is a preview. It is not published to GitHub Pages until you approve it. The live site stays on `main`.

## Run
Any static web server works (relative paths only, no build step, no internet needed):

```
python -m http.server 8000
# open http://localhost:8000/
```

Opening `index.html` directly from disk (file://) will not work, because browsers block ES modules there.
On a phone or PC served over http(s), use the browser's "Install" / "Add to Home Screen" option. A service worker caches everything so it then plays offline.

## How to play
- Drag to turn the box. Tap a part with a glowing orange lamp to zoom in. ◀ Back (or Esc) zooms out.
- A dim blue lamp means that part is waiting for an item. Tap it, then tap the item in **Bag**.
- Number drums: tap a drum or ▲ to count up, ▼ to count down, then **Try it**.
- Place-value track and the difference bar: drag the token (or tap a mark), then **Try it**.
- Bead abacus: tap a rod to add a bead, ▼ to remove one, then **Try it**.
- Keys and gears: tap the one you choose.
- Pip is the small clockwork firefly beside the box. Tap Pip for a hint about where to look next. A wrong answer gets one of three hints. Hints never show the answer.
- The ledger slip is a clue: open Bag and read the 4-digit code, then set it on the Strongbox dial.
- Progress saves automatically. Tap ↺ twice to restart. 🔊 toggles sound.

## Boxes
| Box | Mechanisms | Gives |
|---|---|---|
| 1 The Greeting Dial | 4 number drums (front), place-value track (right), rounding keys (left) | A small brass key |
| 2 The Apprentice Ledger | bead abacus (front), gear lock (right), drawer with 3 drums (left, needs the brass key), difference bar (back) | A ledger slip with a 4-digit code |
| 3 The Workshop Strongbox | 4 number drums that first take the code (front), hundreds keys (right), vault track (left), casket lid drums (top). After it opens, a nested casket asks one short question and a hidden compartment holds a copper gear | The copper gear |
| 4 The Curator's Casket | gear slot on the lid (needs the copper gear), expanded-form dial (front), thousand keys (right), expanded-form plates (left), rounding dials (back) | Fragment 1 and the key to Floor 2 |

Floor 2, the Grand Counting Room, is not playable yet. The Floor 2 key stays in the bag.

Questions are generated with random numbers each time (`src/questions.js`). The word-problem stories and competency labels come from `data/curriculum.json`.

## Saves
The save key is still `mathbox.v0.1.save`, so an older prologue save loads here. A finished prologue keeps Boxes 1–3 solved and starts at Box 4 with the copper gear ready to place. The Floor 1 fragment is awarded by Box 4.

## Files
`index.html`, `src/main.js` (scene, mechanisms, camera, flow), `src/questions.js`, `src/style.css`, `src/vendor/three.module.js` (r160, local), `data/curriculum.json`, `manifest.webmanifest`, `sw.js`, `icons/`.
When you change files, bump `VERSION` in `sw.js` so installed copies update.

## Testing
`?debug=1` exposes `window.mbDebug` (`solveCurrent()`, `solveCasket()`, `state()`, `zoomTo(id)`, ...) for automated playthroughs. It does nothing without the flag.
