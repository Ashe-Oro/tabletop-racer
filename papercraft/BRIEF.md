# Brief: Tabletop Racer, papercraft edition

Use the `papercraft` skill (.claude/skills/papercraft/SKILL.md; read it and the references it points to before writing code). Build a **playable** pop-up papercraft version of Tabletop Racer in this folder.

## v3.6.0 update

The picnic circuit is twice as long and covers four times the area. Keep the car and lane widths at toy scale.
Only the start gantry and countdown unfold at the grid. Background pieces rise when the player first approaches, stay upright on later laps, and fold flat on restart. Ten rows of three gold cards line the road.
Papercraft applies the shared tilt command directly to the wheels, with Classic Stripe’s turn rate and road grip.

## v3.5.1 update

Landscape touch controls use direct tilt, Gas and Reverse under the right thumb, left-thumb item use, fallback arrows and a pause menu.
Holding Reverse brakes the car and then backs it away from kerbs. Release to coast or hold Gas to drive forward.
Five rows of gold cards supply darts, spread shots, bombs, ink slicks, shields and nitro to all four drivers. Picnic scenery
stays beyond the kerbs. The overview, race and finish use full-frame focus. See README.md for controls and URL switches.

## The game
Tabletop Racer is a Micro Machines-style top-down racer on a picnic table. Tiny toy cars race around a track laid over a wooden picnic table with a red/white gingham tablecloth strip, picnic clutter (ketchup and mustard bottles, paper plate, red cups, bottle cap, napkins, fork, picnic basket, sandwich, ants) as scenery outside the kerbs.
Reference art (reference only, do NOT copy pixels; reinterpret everything as folded/cut paper): `reference/`
- cars_v3_{stripe,pickup,f1,taxi}_8dir.png, cars_v3_contact.png, scale_sheet_v3.png (the 4 car designs: striped racer, pickup, F1, taxi)
- picnic_*.png (props), 11/12/13-*.png (screenshots of the current pixel-art game)

## Must have
- Vite or single-page Three.js app (use the skill's kit/templates; three.js via npm or CDN, whichever works offline-safe; prefer npm install into node_modules so it runs offline). `npm run dev` / `npm run build && npm run preview` must work.
- Everything in papercraft: cars are folded/cut cardstock models (layered printed cards, visible fold creases, thin cut edges) in the 4 designs, each with its own colours/livery (striped racer, pickup truck, F1 car, taxi with roof sign). The track is a paper picnic table: printed wood-grain cardstock ground, a gingham cloth strip, paper-collage track boundary, layered die-cut scenery (paper ketchup and mustard bottles as slotted/crossed cards, paper plate with scalloped edge as stepped stack, cups, bottle cap, napkins, basket, fork). Cardstock fibre textures (generate procedurally on canvas), soft coloured shadows, layered paper depth, pop-up feel (props spring up on hinges with overshoot on first approach; countdown cards pop up at the grid).
- Keyboard driving (arrows/WASD), fun arcade handling with drift feel, collisions with cars and kerb walls, and a chase camera with a crisp view from top to bottom.
- A closed circuit with checkpoints; at least one full lap works; 3 AI rival cars (the other designs) following a racing line; lap counter, lap timer, best lap, position. 3-2-1-GO countdown, finish screen with restart (R).
- Car select (1-4 keys or simple screen) is nice to have; default player is the striped racer.
- HUD in paper style (paper UI cards).
- Optional: soft paper sounds via the skill's paper-sound kit, muted by default or after first keypress.
- **Prioritise looking beautiful.** The test: a screenshot should read instantly as a handmade pop-up paper diorama AND as a tabletop racer.

## Verification you must do yourself
- Serve it locally and use Playwright (installed in python; Google Chrome at /usr/bin/google-chrome, use `channel="chrome"` or executable_path, headless, use --use-gl=swiftshader/angle flags if needed; no GPU assumed) to take screenshots: start grid, mid-race, a drift turn, close-up of a car, a wide overview. Save in ./shots/. Use the skill's scripts/capture.py and measure.py if useful.
- Drive the game via synthetic key events to prove a lap can complete; expose a `window.__game` debug hook (state, lap times, teleport/autopilot) to make tests and a ~10s gameplay capture possible. Record a ~10s gameplay mp4 (frame-by-frame screenshots stitched with ffmpeg, or Playwright video) at ./shots/gameplay.mp4.
- Self-critique the screenshots against the skill's checklist (and the two-part test above) and fix the weak points before finishing. Keep CPU use modest (8 cores shared machine): no more than one browser at a time, stop background servers when done.

## Constraints
- Stay inside this folder. Do not push or publish anything. Do not touch /workspace/tabletop-racer.
- Write README.md with how to run. Finish with a short summary: what's built, controls, files, known weak spots.
