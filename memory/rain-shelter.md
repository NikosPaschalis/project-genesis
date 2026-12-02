# Rain shelter study

2 December 2026. The founder singled out the original slate forms as a substantial visual improvement. I reused the exact ledge and fragment meshes from that lab in a walk from a small timber shelter toward the lake. Two pieces of the ledge share the same scale and orientation, with one under the roof and the other exposed to rain. The goal was to see which material and lighting cues help the same stone read from different positions. [Original slate lab](slate-lab.md)

## What the reference suggests

The Elwynn weather frame separates the dark edge of shelter, wet road and pale air, with a warm local light carrying information through the rain. The change in shelter is a visible feature of a place. Hiroshige gives much of the print to quiet water and sky, allowing fine rain lines to show direction without replacing the broad value contrast of the bridge. The shelter study uses the same principles of a readable threshold and restrained streaks. The timber, lantern, lake and shoreline are original. [Blizzard's rain preview](https://www.youtube.com/watch?v=FBmc2eQunoY) · [Inspected Elwynn frame](https://wowguide.net/media/118948af-496f-437a-a6a4-745e9f2843bd/608.webp) · [Hiroshige print](https://www.loc.gov/pictures/item/2009631889/)

## Iteration and review

- The [first opening view](evidence/rain-shelter-2026-12-02/first-shelter-rain.png) missed the roof in frame. A strong point light bleached the left stone and its post. Water stretched into high-contrast bands. At the end of the walk the camera passed most of the slate.
- The revised camera begins farther under a lower eave and turns toward the ledge before reaching the water. A tighter lantern pool keeps the planes of the dry stone visible. Broader, lower-contrast water highlights give the shore more space. The [second opening view](evidence/rain-shelter-2026-12-02/second-shelter-rain.png) still makes wet soil shine like shallow standing water. The [second shore view](evidence/rain-shelter-2026-12-02/second-shore-rain.png) shows too many similar circular impacts.
- In the final pass the soil retains higher roughness, most of its value comes from darkening, and a subset of cells carries smaller rain impacts. For a useful comparison stand at the same viewpoint and toggle **Wet surfaces** and **Rain** independently. Stone changes are easier to read beside the shaded dry sample than in the previous studio. A wet-only rock still resembles dark mottled stone at some angles. The water reacting to rain and the last traces of the shelter make the exposed side easier to identify together.

| Matched view | Captures |
| --- | --- |
| Under the shelter | [Clear](evidence/rain-shelter-2026-12-02/shelter-clear.png) · [Overcast and dry](evidence/rain-shelter-2026-12-02/shelter-overcast-dry.png) · [Wet only](evidence/rain-shelter-2026-12-02/shelter-wet.png) · [Rain](evidence/rain-shelter-2026-12-02/shelter-rain.png) |
| At the eave | [Rain](evidence/rain-shelter-2026-12-02/eave-rain.png) |
| At the shore | [Overcast and dry](evidence/rain-shelter-2026-12-02/shore-overcast-dry.png) · [Wet only](evidence/rain-shelter-2026-12-02/shore-wet.png) · [Rain](evidence/rain-shelter-2026-12-02/shore-rain.png) |

## What carries forward

The [surface study](../experiments/threshold/materials.js) keys the stone and tread to the same analytic exposure mask. It is specific to this roof and keeps a soft runoff edge outside the eave. Dampness drives material color and roughness together, with more roughness retained by soil than by rock. The water has a separate world-space impact pattern. The falling streaks begin outside the roof, with a group at the drip line. Keep the shared exposure idea and the distinct material responses. A rectangular roof approximation and procedural water rings warrant review before applying either to larger scenes.

This is a fixed walking route with a slate composition test, so it leaves free navigation, broader ecology, and independent visual criticism open. The next terrain study can practice quieter reed silhouettes and improve the transition between stone and sediment using the same view to judge results.

The lab lives at `/experiments/threshold/` on the existing Vite dev server. Press W or S or move the slider. Reproduce the images with `node tools/capture-threshold.mjs http://127.0.0.1:5173/experiments/threshold/ releases/threshold-final`. Reduced motion freezes the weather for the comparisons. The browser check also exercises normal animated conditions.

The follow-up [lake water study](lake-water-study.md) adds an original-water comparison, transparent shallows, and planar reflections. This note preserves the earlier weather and shelter results.
