# Pipeline record: Tabletop Racer, papercraft edition

Project: originally built at `/workspace/tabletop-racer-papercraft`; now the `/papercraft/` skin of this repo (`papercraft/`)  
Date: Saturday, 28 November 2026, America/New_York  
Built as a standalone prototype first, then moved into this repo as a skin.

## Goal

Install Shikhar's papercraft agent skill and have Claude Code (Opus, subscription only) build a playable Three.js pop-up paper version of Tabletop Racer: Micro Machines-scale cars on a picnic table, in a handmade cardstock look.

## Tooling and versions

| Item | Value |
|---|---|
| Claude Code | 2.1.322 (`claude` in `~/.local/bin`) |
| Model | `claude-opus-5-5` (`--model opus`) |
| Auth | Subscription login. `ANTHROPIC_API_KEY` was unset for the run. |
| Skill | `xikhar/papercraft` 0.7.0, installed with `npx skills add xikhar/papercraft` |
| Skill commit | `30e9aaff8aa244e2237f3ea8921952dcd2e8cda8` (`skills-lock.json`) |
| Skill paths | `.agents/skills/papercraft` and a copy at `.claude/skills/papercraft` so Claude Code picks it up |
| Runtime | Vite 6 + three.js r187 (npm, runs offline after install) |
| Capture | `tools/shoot.py` (Playwright + Google Chrome, `--use-gl=angle --use-angle=swiftshader`), ffmpeg for the mp4 |

The skill's harness and kit were copied into `src/harness.js` and `src/papercraft/lib/` and left unchanged.

## Usage (before / after)

`/home/box/bin/llm-usage --fresh` could not read Claude weekly or session percentages either before or after the job (it reported "could not read; CLI may be logged out"), even though the CLI was signed in and accepted prompts. Codex was 28.0% of the weekly window, resetting 1 December 2026, 5:04 PM EST, and was not used for this job.

A short pre-check (`claude -p "what exact model id are you?" --model opus`) confirmed `claude-opus-5-5` and used a negligible amount (about $0.04 list on a separate session).

The build session (`843aede0-d78c-43e5-972e-c092277b8bad`) ran from 8:14:59 AM to 9:36:21 AM EST, about 81 minutes of wall time. Claude Code's own end-of-session `cost-state` recorded:

- Model: `claude-opus-5-5`
- List-equivalent cost: **$9.67**
- Output: 141,436 tokens, plus 55,675 thinking tokens
- Cache write: 357,093 tokens (1h ephemeral)
- Cache read: 19,911,754 tokens
- Tool time: ~34 min; API time: ~31 min (22.5 min without retries)

Summing every assistant turn in the transcript gives a higher token total (332,498 output, 764,995 cache write, 44,316,581 cache read). That is a per-turn sum, not a second bill; the $9.67 figure is what Claude Code recorded for the session. A few transient `ECONNRESET` / "no response" errors were retried and the job finished.

Weekly remaining percentage is unknown because the usage CLI could not read it.

## Prompts

The working brief is in `BRIEF.md`. Claude was started with:

```
claude -p "Read BRIEF.md and do it. Use the papercraft skill." \
  --model opus --output-format text --dangerously-skip-permissions
```

The brief asked for: a playable Vite/Three.js prototype in this folder; the four car designs (striped racer, pickup, F1, taxi) as folded cardstock; a paper picnic-table track with ketchup, mustard and plate obstacles; cardstock fibre, fold creases, soft coloured shadows, layered depth, pop-up rise; arrows/WASD driving, at least one lap, simple AI or ghost cars, a lap timer; beauty first; self-capture of screenshots and a ~10 s mp4; a `window.__game` debug hook. Reference art was copied into `reference/` (cars, props, v3 screenshots) and was not to be copied as pixels.

## What was built

A playable 3-lap race on a closed picnic-table circuit (~330 world units), with:

- Four folded-card cars (printed sides, folded top strip, disc wheels; body roll; pencil skid marks when drifting)
- Printed wood-plank ground, gingham cloth, torn grey paper road, red/cream kerb tabs, "Tabletop Grand Prix" gantry and chequered start
- Picnic props on hinges (bottles, cups as open paper tubes, basket, sandwich on a scalloped plate, watermelon, bottle caps, napkins, fork, fruit, etc.), with a pop-up overshoot at load and on restart
- 3 AI rivals on a racing line, checkpoints at 25/50/75% of the lap, paper HUD, results sheet, countdown cards
- Controls: arrows/WASD, Space to drift, 1–4 to pick a car, R to restart, M for paper sounds

Claude verified: autopilot finished 3 laps (17.8 / 16.2 / 16.2 s) in 1st; a scripted arrow-key drive completed a lap in 18.2 s; R and 1–4 worked. Load time on software GL was cut from ~48–95 s to ~3 s by forcing large printed grounds onto the CPU canvas path.

## Iterations (inside the single Claude run)

No second Claude session was started. Inside this run Claude captured, reviewed and fixed several times:

1. Early stills `t_grid` / `t_rise` (later removed): first full table and start camera.
2. `a_*` / `b_*` review stills (later removed): cups and apples read as red X-shapes from above; some cards were edge-on slivers; kerb tabs on straights were knife-thin. Fixes: cups became open paper tubes, apples became stacked slices, cards turned to face the camera, every kerb tab leans out ~30°. Wood was paled and shadows deepened.
3. Official stills recaptured after those fixes, plus a cups close-up check (not kept).
4. Gameplay video was recaptured more than once (300 frames at 30 fps, stitched with ffmpeg) after small car/print tweaks (including a stripe-roof UV flip).
5. Final set written at 9:29–9:35 AM EST, then README, then the process exited.

A follow-up Opus pass was not run. The stills and video already read clearly as papercraft and as a tabletop racer, and further iteration would have spent more of the weekly window on polish rather than a broken look.

## Artifacts

All under `/workspace/tabletop-racer-papercraft/shots/`:

| File | What it shows |
|---|---|
| `start_grid.png` | Behind the player at the grid, countdown cards and picnic basket in frame |
| `overview.png` | Whole table, gingham, props, gantry, cars on the start straight |
| `popup_midrise.png` | Props mid-rise on their hinges (the pop-up beat) |
| `mid_race.png` | Pack in a bend, picnic clutter in the infield |
| `drift.png` | Cars in a sweeper beside the gingham and watermelon |
| `car_closeup.png` | Folded stripe, taxi and F1, printed layers and cut edges readable |
| `finish.png` | Results sheet after a 3-lap race (1st, 0:50.20, best 0:16.17) |
| `gameplay.mp4` | 10.00 s, 1280×720, 30 fps, H.264, ~7.9 MB. Autopilot with two scripted handbrake bursts, not a human player. |

How to run:

```bash
cd /workspace/tabletop-racer-papercraft
npm install
npm run dev          # http://127.0.0.1:5173
# or
npm run build && npm run preview   # http://127.0.0.1:4173
```

Optional URL flags: `?car=pickup|f1|taxi|stripe`, `?ss=2`, `?diag=key`, `?capture`. See `README.md` for controls and the `window.__game` / `window.__papercraft` hooks.

## Quality check

**Does it read as papercraft?** Yes. Dead-matte cardstock, visible cut edges and fold lines, printed collage on the cars and bottles, fibre on the wood and road, soft amber shadows, tilt-shift macro depth, hinge rise, paper HUD tags. The basket weave, open cup, scalloped plate and ketchup/mustard crosses are especially convincing in close-up.

**Does it read as a tabletop racer?** Yes. Tiny cars on a picnic table, a closed paper track with kerbs and a start gantry, a four-car pack, lap/position HUD, and picnic obstacles used as scenery the way the pixel game uses them.

## Weak spots (honest)

- The gameplay video is autopilot plus two scripted Space taps, not a human driver.
- AI is easy and bunches/bumps in the first bends (visible in the later video frames).
- The grade is quite warm and orange; mid-race shots still show a lot of bare road in the sharp band.
- Some verge confetti, nuts and stacked apple slices look a bit thin or busy at a distance.
- Cars themselves do not pop up; they are already on the grid. Props do.
- The HUD and help strip are flat HTML over the 3D view, so they are not in the tilt-shift (readable, but not paper in the same space). The finish sheet is better.
- Sound was not listened to in this review; Claude says it is paper flaps on pop-ups and collisions only, no engine.
- Props are scaled ~0.6–0.7× the art-sheet sizes so the table stays raceable.
- Live frame rate was only measured under software GL in headless Chrome, not on a real GPU.
- A tiny pale mark sometimes sits near the top of the overview, likely a piece of life (butterfly/confetti) rather than a bug.

No licensed packs were added. The original pixel-art game was used as reference only.
