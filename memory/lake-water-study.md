# Lake water study

2 December 2026. The founder liked the rain shelter's weather, depth fog and lighting, and found the water less convincing. The original lab water used stretched procedural color bands, material highlights and rain rings on an opaque plane. It hid the submerged bed and responded weakly to the shapes around it.

## What Forever does well

In the matched Dustwallow frames I inspected, the original water has a broad uniform shimmer. The revised frame places a small trail of bright highlights beneath the moon while keeping the surrounding marsh and water dark. The two daylight demonstration stills use a similar relationship on larger waves. The streak of light breaks up into separate glints, and its direction remains readable through haze. In the interview Jason Scott describes river flow curving around rocks and foam at impacts. The rain shelter is a quiet lake, so this study uses angle-dependent reflections and a light path, leaving river flow and foam for a different scene. I inspected the matched images and published stills. The sources establish appearance and art intent, with no claim that Genesis uses Blizzard's implementation. [BlizzCon water and reflection segment](https://www.youtube.com/watch?v=bsg2HmvLT-A&t=1557s) · [Matched Dustwallow frames](https://www.wowhead.com/classic/de/news/wow-forever-introduces-huge-graphics-upgrades-to-a-classic-world-382929) · [Developer interview and daylight stills](https://www.creativebloq.com/features/world-of-warcraft-forever-is-bringing-azeroth-back-to-life-as-it-lives-in-our-heads-without-losing-what-made-it-special)

## Matched renders

Select **Water** in [Rain Shelter](../experiments/threshold/index.html). **Original** keeps the previous material. **Depth + sky** lets the bed show through in the shallows and returns more sky color at a grazing angle. **Reflections** adds a half-resolution mirrored render with surface distortion. All three use the same scene, camera, sky and weather in the matched views. A few chips were placed underwater for the comparison. The camera, shelter and overcast lighting retain their roles from the [previous study](rain-shelter.md).

| View | Original | Depth + sky | Reflections |
| --- | --- | --- | --- |
| Shore in rain | [Original](evidence/lake-water-2026-12-02/shore-rain-original.png) | [Shallows and sky](evidence/lake-water-2026-12-02/shore-rain-depth.png) | [Mirrored shoreline](evidence/lake-water-2026-12-02/shore-rain.png) |
| Shore in clear weather | [Original](evidence/lake-water-2026-12-02/shore-clear-original.png) | | [Mirrored shoreline](evidence/lake-water-2026-12-02/shore-clear.png) |

The [first reflected pass](evidence/lake-water-2026-12-02/first-reflected-rain.png) had shallow color and a small reflected reed silhouette, but lacked a readable submerged object. The next pass added the shallow slate chips and a clear-weather sun that shares the water highlight's direction. Its [rain frame](evidence/lake-water-2026-12-02/second-reflected-rain.png) still carried regularly spaced bright bands into the distance. The final pass offsets the wave phase, reduces distant normal variation, and shares the shaped bank profile with the water material. Rain impacts still have a sampled-cell character in still frames.

The shallows made the largest difference under overcast. The mirrored reeds make contact with the water more legible. Clear light shows a larger difference between the broad glare of the original material and the localized light path in the reflected pass. The lake remains a flat surface with perturbed normals, transparent shallows and reflected scenery. There is no refraction or displaced water geometry. An independent visual review and hardware frame-time measurements remain open.

## Integration decision

Keep the reflection experiment in the lab. Its mirrored camera adds another scene render, and the playable Reach has a larger environment and a different renderer path. The most portable result is the shallow-water cue. It can be tested with the existing Reach shoreline and sky before choosing a whole-lake reflection method. The lab uses the standard Three.js [reflector node](https://threejs.org/docs/pages/ReflectorNode.html) and the [water material](../experiments/threshold/water.js) retains a single-pass option.

Run `node tools/capture-threshold.mjs http://127.0.0.1:5173/experiments/threshold/ releases/water-final` to reproduce the frames. Reduced motion holds the weather constant for the comparisons. The check also exercises normal animation and tests that the three water settings produce distinct frames. External imagery was used for private study.

The follow-up [Reach shallows](reach-shallows.md) carries the visible-bed cue into the playable landscape and documents the matched result.
