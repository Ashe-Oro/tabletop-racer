# Tabletop Racer: papercraft edition

Race four folded-card cars through four pop-up circuits in three.js. Drive close to a piece to unfold it.
The scenery stays upright for the rest of the race and folds flat when you restart.
On Picnic, the pieces closest to the grid begin to unfold at GO. On the three new tracks,
the scenery waits until you drive away from the grid.

## Tracks

| Circuit | Direct link | Along the route |
|---|---|---|
| Picnic Circuit | [Play Picnic](/papercraft/?track=picnic) | The original picnic table, with gingham, a sandwich plate, cottages and windmills. |
| Downhill Mountain | [Play Downhill Mountain](/papercraft/?track=mountain) | Descending switchbacks between snow-roofed chalets, cable cars and alpine ridges. |
| Beach | [Play Beach](/papercraft/?track=beach) | Packed sand joins a timber boardwalk beside curling waves and striped parasols. |
| Backyard BBQ | [Play Backyard BBQ](/papercraft/?track=bbq) | A toy-scale lap of the lawn and patio, past a kettle grill, lawn chairs and red party cups. |

The homepage has an overview card for each course. In a race, use the **Track** selector on desktop or open
the pause menu on a phone. Switching starts a fresh race on the chosen course. R and H restart the current
course. A visit to `/papercraft/` or an unrecognised `?track=` value opens Picnic Circuit.

## Run

This is the `/papercraft/` skin of the Tabletop Racer site. From the repo root:

```bash
npm install
npm run dev      # open http://localhost:5173/papercraft/ (skin picker at /)
npm run build    # builds every skin into dist/
```

Not yet ported from Classic: Time Trial mode, off-track respawn (T / Backspace), `?laps=N`, `?autopilot=1`, `?speed=`.

URL options: `?car=pickup|f1|taxi|stripe` sets the starting car. The kit's harness switches also work:
`?ss=2` (supersampled stills), `?diag=key` (key light only), `?capture` (no hint).

## Controls

| Key | Action |
|---|---|
| Arrow keys / WASD | drive (up = throttle, down = brake / reverse, left / right = steer) |
| E / Enter | use the held item |
| Space | handbrake: slide the tail for a drift |
| 1-4 | choose your car (striped racer, pickup, F1, taxi) during the countdown or on the results sheet |
| R / H | restart the race and fold the scenery flat for another first lap |
| M | mute / unmute the paper sounds (sound starts after the first key press) |

The race is 3 laps against 3 AI cars. A lap only counts once you have passed all checkpoints (at 25 %, 50 % and 75 %
of the lap). The HUD shows lap, race time, best lap and position. The results sheet slides up when you finish.

On a phone, turn to landscape and tap **Tap to start**. Hold **Gas** with your right thumb to drive forward.
Hold **Reverse** beside it to brake and back up, then release to coast. Gas takes priority if you hold both.
Tilt right or left to turn the wheels immediately. The car grips through a fast bend like Classic’s Stripe. A level phone goes straight within three degrees of neutral. Pause to set Low, Normal or High sensitivity,
re-centre the phone, or enter full screen on supported browsers. If motion is unavailable, use the steering arrows. Keyboard driving
takes over until you hold Gas or Reverse again. Use `?mobile=1` or `?mobile=0` to override detection.

## Track items

Drive over one of the gold question-mark cards to fill an empty item slot. Ten rows of three span the road, and a collected card returns
after four seconds. Press **E** or **Enter**, or tap **Use item** with your left thumb. Rivals collect and use the same cards.
Add `?items=0` to race with a clear track and no items.

| Item | Role | What it does |
|---|---|---|
| Paper Dart | Offensive | Sends a folded dart straight ahead. |
| Dart Spread | Offensive | Fires three short-range darts in a fan. |
| Pop Bomb | Offensive | Drops behind the car, arms, then bursts on contact or when its fuse expires. |
| Ink Slick | Defensive | Leaves a blot behind that spins out pursuers. |
| Folded Shield | Defensive | Protects against one hit or lasts six seconds. |
| Nitro | Defensive | Kicks the car forward and raises its top speed briefly. |

## Files

- `index.html`: the page.
- `src/main.js`: the world build, prop
  placement, kerbs, countdown cards, life (ants, butterflies, leaves, cloud shadows, confetti), pencil skid
  marks, the camera and the `window.__game` debug hook.
- `src/track.js`: the circuit as a closed spline, resampled by arc length, with nearest-point and curvature queries.
- `src/game.js`: car physics (arcade grip and drift), wall and car collisions, AI racing line, checkpoints,
  laps and positions.
- `src/cars.js`: the four folded-card car models (profile sides, folded top strip, disc wheels, design extras).
- `src/props.js`: the picnic pieces (crosses, folded prisms, flat stepped stacks) and their prints.
- `src/hud.js`, `src/mobile.js`, `src/drive.js` and `src/ui.css` implement race timing slips, touch controls and results.
- `src/items.js` and `src/item-art.js` implement item simulation and reusable folded models.
- `src/tracks.js` selects the course and lens. The files in `src/tracks/` supply each route, palette, ground print and scenery layout.
- `src/road-print.js` prints the road, grid and markings on each course's ground.
- `src/gantry.js` builds the start arch. Picnic's banner unfolds from a crease above the crossbar.
- `src/scenery.js` lays out each piece beyond the kerbs and tracks first visits. `src/track-scenery.js` connects visits to the paper hinges.
- `src/garden.js` and `src/picnic.js` build the original picnic pieces.
- `src/harness.js`, `src/papercraft/lib/`: the papercraft harness and kit, adapted for the mobile pause gate and full-frame focus.
- Screenshots and a gameplay clip are in PIPELINE.md / the PR description.

## Debug hook (`window.__game`)

`state` (phase, time, lap, checkpoint, lap times, best, position, speed, slip), `cars()`, `setAutopilot(bool)`,
`suggest()` (the AI's input for the player, used to drive with synthetic key events), `key(code, down)`,
`teleport(frac, lat, speed)`, `popups()` (positions, trigger radii and hinge state), `selectCar(key)`, `restart()`, `look(x, z, dist)` / `lookOff()` (review framing).
The papercraft harness hook `window.__papercraft` gives the fixed clock: `restart()`, `step(seconds, fps)`,
`resume()`.

Example (in the browser console or Playwright): `__papercraft.restart(); __game.setAutopilot(true);
__papercraft.step(60, 30); __game.state.laps`.

## Credits

Built with Claude Code (Opus 5.5) using the [xikhar/papercraft](https://github.com/xikhar/papercraft) agent skill (MIT, v0.7.0, commit 30e9aaf). `src/harness.js` and `src/papercraft/lib/` are adapted from that skill's harness and kit. See `PIPELINE.md` for the build record.
