# Tabletop Racer: papercraft edition

A playable toy-car racer on a picnic table, built as a pop-up paper diorama in three.js. Every piece is printed
cardstock: folded paper cars, a torn grey paper road, kerbs made of red and cream tabs, picnic clutter that springs up
on hinges, a tilt-shift macro lens, and soft amber shadows.

## Run

This is the `/papercraft/` skin of the Tabletop Racer site. From the repo root:

```bash
npm install
npm run dev      # open http://localhost:5173/papercraft/ (skin picker at /)
npm run build    # builds every skin into dist/
```

Not yet ported from Classic: track items (Nitro, Oil Slick, Bullet, Shotgun, Bomb), Time Trial mode, off-track respawn (T / Backspace), `?laps=N`, `?autopilot=1`, `?speed=`.

URL options: `?car=pickup|f1|taxi|stripe` sets the starting car. The kit's harness switches also work:
`?ss=2` (supersampled stills), `?diag=key` (key light only), `?capture` (no hint).

## Controls

| Key | Action |
|---|---|
| Arrow keys / WASD | drive (up = throttle, down = brake / reverse, left / right = steer) |
| Space | handbrake: slide the tail for a drift |
| 1-4 | choose your car (striped racer, pickup, F1, taxi) during the countdown or on the results sheet |
| R | restart the race (the table folds flat and pops back up) |
| M | mute / unmute the paper sounds (sound starts after the first key press) |

The race is 3 laps against 3 AI cars. A lap only counts once you have passed all checkpoints (at 25 %, 50 % and 75 %
of the lap). The HUD shows lap, race time, best lap and position. The results sheet slides up when you finish.

## Files

- `index.html`: the page.
- `src/main.js`: the paper spec (comment at the top), the printed ground (planks, gingham strip, road), prop
  placement, kerbs, gantry, countdown cards, life (ants, butterflies, leaves, cloud shadows, confetti), pencil skid
  marks, the camera and the `window.__game` debug hook.
- `src/track.js`: the circuit as a closed spline, resampled by arc length, with nearest-point and curvature queries.
- `src/game.js`: car physics (arcade grip and drift), wall, obstacle and car collisions, AI racing line, checkpoints,
  laps and positions.
- `src/cars.js`: the four folded-card car models (profile sides, folded top strip, disc wheels, design extras).
- `src/props.js`: the picnic pieces (crosses, folded prisms, flat stepped stacks) and their prints.
- `src/hud.js`: the paper HUD and the results sheet.
- `src/harness.js`, `src/papercraft/lib/`: the papercraft skill's harness and kit, copied unchanged.
- Screenshots and a gameplay clip are in PIPELINE.md / the PR description.

## Debug hook (`window.__game`)

`state` (phase, time, lap, checkpoint, lap times, best, position, speed, slip), `cars()`, `setAutopilot(bool)`,
`suggest()` (the AI's input for the player, used to drive with synthetic key events), `key(code, down)`,
`teleport(frac, lat, speed)`, `selectCar(key)`, `restart()`, `look(x, z, dist)` / `lookOff()` (review framing).
The papercraft harness hook `window.__papercraft` gives the fixed clock: `restart()`, `step(seconds, fps)`,
`resume()`.

Example (in the browser console or Playwright): `__papercraft.restart(); __game.setAutopilot(true);
__papercraft.step(60, 30); __game.state.laps`.

## Credits

Built with Claude Code (Opus 5.5) using the [xikhar/papercraft](https://github.com/xikhar/papercraft) agent skill (MIT, v0.7.0, commit 30e9aaf). `src/harness.js` and `src/papercraft/lib/` are that skill's harness and kit, copied unchanged. See `PIPELINE.md` for the build record.
