# MathBox: The Archive of Wonders — v0.1 (Prologue)

A 3D puzzle-box math game for Grade 4 (DepEd MATATAG, Q1 Number & Algebra), in the spirit of *The Box / The Room*.
v0.1 contains the Prologue room, **The Welcome Workshop**: three nested boxes about place value and addition.

## Run
Any static web server works (relative paths only, no build step, no internet needed):

    cd v0.1
    python -m http.server 8000
    # open http://localhost:8000/

Opening `index.html` directly from disk (file://) will not work, because browsers block ES modules there.
On a phone or PC served over http(s), use the browser's "Install" / "Add to Home Screen" option. A service worker caches everything so it then plays offline.

## How to play
- Drag to turn the box. Tap a part with a glowing orange lamp to zoom in. ◀ Back (or Esc) zooms out.
- Number drums: tap a drum or ▲ to count up, ▼ to count down, then **Try it**.
- Place-value track: drag the brass token (or tap a column), then **Try it**.
- Bead abacus: tap a rod to add a bead, ▼ to remove one, then **Try it**.
- Keys and gears: tap the one you choose.
- A wrong answer gets one of Pip's hints. Hints never show the answer.
- Progress saves automatically. Tap ↺ twice to restart. 🔊 toggles sound.

## Boxes
| Box | Mechanisms (face) | Math |
|---|---|---|
| 1 The Greeting Dial | 4 number drums (front), place-value track (right), rounding keys (left) | compose from place values, identify a digit's place, round to the nearest 10 |
| 2 The Apprentice Ledger | bead abacus (front), gear lock (right), drawer with 3 drums (left) | 3-digit + 2-digit with regrouping, missing addend, 3-digit + 3-digit with regrouping |
| 3 The Workshop Strongbox | 4 number drums (front), hundreds keys (right), vault track (left), casket lid drums (top) | expanded to standard form, round to the nearest 100, place of a digit, 4-digit addition word problem |

Questions are generated with random numbers each time (`src/questions.js`); the word-problem stories and competency labels come from `data/curriculum.json`.

## Files
`index.html`, `src/main.js` (scene, mechanisms, camera, flow), `src/questions.js`, `src/style.css`, `src/vendor/three.module.js` (r160, local), `data/curriculum.json`, `manifest.webmanifest`, `sw.js`, `icons/`.
When you change files, bump `VERSION` in `sw.js` so installed copies update.

## Testing
`?debug=1` exposes `window.mbDebug` (`solveCurrent()`, `state()`, `zoomTo(id)`, ...) for automated playthroughs. It does nothing without the flag.
