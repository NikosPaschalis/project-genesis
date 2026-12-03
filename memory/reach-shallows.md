# Shallows in the playable Reach

2–3 December 2026. The [lake lab](lake-water-study.md) separated the visible bed, angle-dependent sky light, and actual reflections. The [founder reference study](water-ideas.md) reinforced the importance of where water meets scenery. I brought the visible-bed cue into the playable world, using the existing bridge footing and shore reeds as points of comparison.

## What changed

When the landscape initializes, [the depth bake](../src/lake-depth.js) rasterizes the rendered terrain triangles into a 512 × 512 single-channel texture. It stores the first 1.5 m of depth relative to the existing water surface. Rasterizing the triangles keeps this approximation aligned with the actual jittered terrain mesh. A shallow pixel blends with the rendered shore behind it. The blend fades with depth, with more grazing views, and over distance. The existing surface glints and directional sun highlight remain part of the same shader. Translucent mist draws over the result.

This is a fixed-bed approximation with one additional texture sample in the water shader and a 256 KiB texture. It reveals the rendered bed and footings through ordinary blending. Refraction, moving water geometry and a second scene render remain lab questions. The existing walkability and bridge levels use the same geography.

## Matched renders

The control is commit `b521939`, which uses the playable water from the GitHub checkpoint. Both captures run at 880 × 550 with identical cameras and fixed weather times. Time 45 gives the clearer condition and time 15 the mistier condition.

| View | Control | With shallows |
| --- | --- | --- |
| Bridge approach | [Before](evidence/reach-shallows-2026-12-02/before-turn-to-crossing.png) | [After](evidence/reach-shallows-2026-12-02/after-turn-to-crossing.png) |
| West bank looking down | [Before](evidence/reach-shallows-2026-12-02/before-west-shallows.png) | [After](evidence/reach-shallows-2026-12-02/after-west-shallows.png) |
| Same view in mist | [Before](evidence/reach-shallows-2026-12-02/before-west-shallows-mist.png) | [After](evidence/reach-shallows-2026-12-02/after-west-shallows-mist.png) |
| Channel from the bridge | [Before](evidence/reach-shallows-2026-12-02/before-bridge-channel.png) | [After](evidence/reach-shallows-2026-12-02/after-bridge-channel.png) |
| Reeds at the east bank | [Before](evidence/reach-shallows-2026-12-02/before-east-shallows.png) | [After](evidence/reach-shallows-2026-12-02/after-east-shallows.png) |

The west-bank footing now continues into the sand through a blue-green veil. On the east bank, the sand texture shows through the shallows behind the reeds and disappears toward the center. From the bridge, the existing sun path remains clear and most of the channel reads as deep. Transparent water is most valuable where the player can look down or where a nearby shape crosses the waterline. The renderer submitted the same draw and triangle counts at all five positions. The capture does not measure hardware frame time. [Control renderer counts](evidence/reach-shallows-2026-12-02/before-renderer.json) · [Updated renderer counts](evidence/reach-shallows-2026-12-02/after-renderer.json)

Run `node tools/capture-views.mjs . releases/reach-water/first water frames` to reproduce the five poses. Use a separate extracted control checkout for the other half of the comparison. The production build and all 12 world tests passed, including a depth raster test for shoreline orientation, interpolation and uncovered texels. The art assessment is a self-review. The part worth carrying forward is the clear contact at the pier and bank, especially from walking height.

The keyboard-and-pointer replay walked the crossing in both directions and verified exploration observations and save reload. The local development server served the new water code through the normal game URL. The production build reported the existing bundle-size warning.
