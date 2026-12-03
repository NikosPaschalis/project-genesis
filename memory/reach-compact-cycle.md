# A compact Reach with continuous weather

3 December 2026. The founder asked for one system that could carry rain, cloud, daylight and moonlight through the same scene. They also observed that the small Rainbreak scene felt more credible than the open ground in the larger Reach. I used `f2a67f0` as the playable baseline and worked on `reach/compact-cycle`.

## The same weather through dusk

Two smooth, seeded fields drive cloud cover and moisture. A shower can start, peak, or end at any hour. Samples from the preceding minute leave dampness on exposed surfaces after the rain has passed. A separate 264-second solar clock moves the sun and moon and supplies changing daylight, colour and shadow direction to the same sky, water and fog. The moon's disc and its light diminish behind heavy cloud. Grass wind and lake impacts respond to the weather. Shadow maps refresh after a small change in light direction, with looser updates when the direct light is weak.

`/?seed=378` repeats the test sequence. The seed can be combined with a starting clock hour such as `/?seed=378&time=21`, and both clocks advance during play. Ordinary visits pick a seed when the scene starts. Saved positions and journal entries still belong to the expedition, with no weather state added to the save. Reduced motion holds the initial view.

## Where the walk got smaller

The rectangular traversal envelope contracted from 134 × 149 to 97 × 108 metres, about 48% by area. This pulled the unused outer flats in around the existing discoveries, crossing and alternate banks. The shoulders rise toward the new perimeter. The distant mountain forms still provide a reference for scale. Saved positions that fall beyond the new boundary resolve to the overlook through the existing save validation. The journal remains available.

I worked on the descent as a short sequence from close pines and layered slate to the open water and workshop. The path follows a narrower curve between the banks. Ferns sit at rock shoulders and a shallow runnel with intermittent stone lining runs beside the tread. Those placements explain the empty walking space in the middle. They also help break down the larger slate faces at foot level. The first render showed the old per-face paint as angular bands at the narrowing. The new tread pigment follows the curve in the surface shader and fades before the back ridge. A slower default walk suits the shorter route and gives the player more control on the workshop approach. Shift still lets the player cover distance quickly.

## Evidence and remaining work

Use `node tools/capture-views.mjs . releases/reach-compact-review compact` for the fixed route and the seeded weather frames. The test hook advances the actual in-game clock with the same seed through daylight rain, dusk rain, night rain, residual wetness and a clear moonlit view. The camera stays in the workshop for those comparisons. The most useful area comparison matches the older overlook and descent poses.

| Comparison | Result |
| --- | --- |
| [Previous overlook](evidence/reach-rainbreak-2026-12-03/overlook.png) and [compact overlook](evidence/reach-compact-cycle-2026-12-03/overlook.png) | Stone, ferns and conifer branches enclose the near path. The critic found that one added pine covered the distant ring. Moving it onto the outer shoulder recovered the central opening, with birch branches still masking part of its right edge. |
| [Previous descent](evidence/reach-rainbreak-2026-12-03/descent.png), [compact descent](evidence/reach-compact-cycle-2026-12-03/descent.png) and [look back](evidence/reach-compact-cycle-2026-12-03/trail-lookback.png) | The irregular plants and stone lining give the lower shoulders a purpose and keep a continuous walking strip visible. The critic saw the workshop door and ramp resolve as the destination on descent. They are clearly visible from the [hamlet](evidence/reach-compact-cycle-2026-12-03/hamlet.png). |
| [Day rain](evidence/reach-compact-cycle-2026-12-03/day-rain.png), [dusk rain](evidence/reach-compact-cycle-2026-12-03/dusk-rain.png), and [night rain](evidence/reach-compact-cycle-2026-12-03/night-rain.png) | The independent critic read this as one shower. Streaks stay outside the warm doorframe while the bank darkens. |
| [Wet night after the shower](evidence/reach-compact-cycle-2026-12-03/night-wet.png) and [later moonlight](evidence/reach-compact-cycle-2026-12-03/moonlight.png) | The timer and wetness checks confirm the ground dries on its own schedule. The wet surface is less obvious in dark stills than the change in direct light or the disappearance of active rain. |

The software browser captured ten fixed views without errors. The production build and 15 world checks passed, including the independent weather clocks, wetness and the new traversal bounds. Desktop and touch input checks passed during integration. The replay with the slower walking pace entered and left the workshop, crossed the bridge in both directions, and verified journal order and reload. In matched descent views, the renderer count goes from 220 to 224 draws and from 153,055 to 192,116 submitted triangles. Keep this as a local density benchmark until hardware frame time is measured. [Updated renderer counts](evidence/reach-compact-cycle-2026-12-03/renderer.json)

The compact descent is the section with the most deliberate density. The crossing and far banks still open into larger views. Retain the opening contrast and the drainage details when extending this approach toward the next arrival pocket.
