# Track data

`index.json` lists track IDs in menu order. Each ID names one file, `<id>.json`.
A track is a closed loop. It uses classic pixels (px), with +x right and +y down
from the top-left of the table. For another renderer multiply all positions,
dimensions and distances by its scale (renderer units / px). With a horizontal
3D playfield, use JSON x as world x and JSON y as world z. Keep fractions and
scales dimensionless. Rotations are radians clockwise from +x in the playfield.

Each track defines these fields.

| Field | Meaning |
| --- | --- |
| `id`, `name`, `blurb` | Stable machine ID, display name and picker description. |
| `surface` | Surface theme key. The classic themes are `tablecloth`, `wood`, `workbench` and `tile`. |
| `table` | Surface bounds as `{width, height}`. |
| `halfWidth` | Default road half-width in px. |
| `centerline` | Control points `{x, y, halfWidth?}` in driving order. The last point connects back to the first, which also defines the start line. |
| `startGrid` | Four ordered `{distance, lane}` slots. Distance is measured from the start line in px and wraps around the lap. A negative distance is behind the line. |
| `checkpoints` | Ordered lap fractions, starting with 0 for the start and finish line. |
| `items` | Pickup rows `{at, lanes}`. Each `at` is a lap fraction and `lanes` is an array of lateral offsets in px. |
| `props` | Placements `{type, x, y, rotation, scale, solid}`. Type selects a skin asset, scale multiplies its native size, and solid enables collision. |
| `obstacles` | Animated ant rows `{type: "ants", from, to, count, lane?, scale?, walkDistance?}`. From and to are lap fractions, count is the number of ants, and lane and walkDistance are in px. An empty array means none. Ants are scenic. |
| `gimmicks` | Optional array of the track features below. |
| `gateHalfWidth`, `respawnDistance` | Optional px overrides for checkpoint acceptance half-width and off-course recovery distance. |

The classic game samples the closed, uniform Catmull–Rom centerline at 36 steps
per control-point interval. Fractions in `[0, 1)` refer to cumulative sampled
arc length divided by the lap length. Lane offsets are perpendicular to the
driving direction, positive toward the driver's right.

| Gimmick | Parameters |
| --- | --- |
| `jump` | `at` is the launch fraction and `length` is the span in px. |
| `narrow` | `from`, `to` are the half-open range of lap fractions and `halfWidth` overrides road width in px. |
| `slick` | `polygon` is an ordered list of world `{x, y}` vertices bounding the low-grip area. |
| `boost` | `at` is the entry fraction and `length` is the span in px. Optional `lane` and `halfWidth` delimit its lateral footprint. |

## Optional shortcuts

`shortcuts` is an optional array. A renderer can continue to use the closed
main road alone. Each branch is an open polyline with round joins.

| Field | Meaning |
| --- | --- |
| `id`, `name` | Unique identifier within this track and display name. |
| `from`, `to` | Main-lap fractions at departure and rejoin. A branch goes forward, spans at most a quarter lap, and never crosses the start line. |
| `points`, `halfWidth` | Two or more ordered world points, starting and ending within 2 px of the corresponding main samples. The branch is narrower and shorter than the bypassed road. |
| `gate` | Midpoint checkpoint with world `x`, `y`, forward `rotation` in radians and lateral `halfWidth` in px. |
| `skipsCheckpoints` | Ordered zero-based indices of all main checkpoints strictly between `from` and `to`. A local forward crossing of the branch gate grants the remaining indices only if the next expected checkpoint belongs to this list. |
| `hazard` | Either `slick` or `chicane`. The actual surface or solid obstacles are defined in the usual gimmick and prop arrays. |
| `aiPace` | Optional fraction of normal AI target speed while on the branch, in (0, 1]. Defaults to 0.70 for a chicane and 0.80 for a slick. Corner braking and obstacle avoidance still apply. |
| `aiUse` | Chance from 0 through 1 that a rival chooses the branch on a lap. |
| `items` | Rows of pickups with `t` in [0, 1], measured by distance along the open polyline, and `lanes` in lateral px. |
