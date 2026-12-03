# Rainbreak craft in The Quiet Reach

The [continuous weather study](reach-compact-cycle.md) records the current play address options. The fixed weather presets described below belong to this older checkpoint.

3 December 2026. After walking Rainbreak Pass, the founder asked to carry its meshes and weather into the main game. I agreed and used the west-bank descent, workshop threshold, and crossing as one continuous test route. The experimental pass remains available. The comparison baseline is `47957aa`, and the playable integration is on `reach/rainbreak`.

## What transferred

- The pines on the descent and around the far landing use the Shore Pine's bent trunks, exposed branches and original cutout foliage. Two seeded forms split the repeated silhouettes, with simpler geometry than the close-up lab tree. Smaller instancing tiles keep far and off-screen groups out of the color pass. The birch clumps are smaller near the vista.
- Scenic stones now use the Rainbreak slate's tapered fractured contours. The west descent has crooked, layered ledges planted into the bank, with smaller stones along its foot. Their exposed faces retain distinct values in overcast, and upward surfaces receive restrained moss tinting. Keep the taller pieces off the tread and retain the established exploration layout.
- The normal expedition now cycles from sunbreak through cloud and rain to sun on wet surfaces. Light, sky, haze, rain, wind on grass, wetness and lake impacts respond to the same weather state. Rain is allocated in seeded local tiles around the player. The cottage roof shapes mask rain and ground wetness, while a warm lamp gives the workshop a visible threshold. Wetness lingers after the last rain.
- The larger world uses a half-resolution local mist pass with 20 depth-bounded samples and a depth-aware composite. It uses the sun shadow map for canopy occlusion, with ground fog over the lake and a denser pocket in the west grove. The main game's existing distance haze still keeps the far ridges separated. The recorded art-study query views retain their earlier lighting path.

## Review

The first playable render spread too much gold fog across the basin. It blurred the distant ring and weakened the shadow separation around the workshop. I moved the brighter volume into the grove, reduced the lake scattering, and softened the volume's depth comparison at thin edges. The outdoor rule from Rainbreak also needed an actual roof fit. I used the cottage layout's rotated footprints and roof overhangs, then checked from inside the room looking out.

| Matched view | Observation |
| --- | --- |
| [Overlook before](evidence/reach-rainbreak-2026-12-03/before-overlook.png) and [after](evidence/reach-rainbreak-2026-12-03/overlook.png) | The independent critic called out the tall first stone stack and haze competing with the ring. I lowered the stones, kept the densest mist on the tree side of the descent, and restored more contrast in the sky and far bank. |
| [Descent before](evidence/reach-rainbreak-2026-12-03/before-descent.png) and [after](evidence/reach-rainbreak-2026-12-03/descent.png) | The dressed ledges give the woodland side a broken edge. The lantern still draws the eye to the ramp despite the more detailed surroundings. |
| [Rain on the crossing](evidence/reach-rainbreak-2026-12-03/crossing.png) and [workshop looking out](evidence/reach-rainbreak-2026-12-03/under-roof.png) | Water impacts and moving rain separate exposed travel from the sheltered room. The independent critic could follow the bridge in rain, although the pine silhouettes become subdued and the pale trunks do more of the far landing's orientation work. |
| [Doorway during rain](evidence/reach-rainbreak-2026-12-03/doorway-rain.png) and [after the sun returns](evidence/reach-rainbreak-2026-12-03/doorway-wet-sun.png) | The same interior stays dry in both, while the exterior paving and threshold respond to the weather. |

The normal start is `/`. For a repeatable walk, use `/?weather=overcast`, `/?weather=rain`, `/?weather=sunbreak`, or `/?weather=moon`. In the normal game the first heavy rain arrives around 45 seconds. With reduced motion enabled, the chosen weather and the weather clock stay still. The matched capture route is `node tools/capture-views.mjs . releases/reach-integrated weather`. The capture script sets the weather clock and viewpoint through a test-server hook, and the same route can run against the pinned checkout.

The final build and 13 world tests passed, including wetness after rain. The desktop and touch replays, east-bank crossing in both directions, and expedition continuity checks passed during integration. The final fixed views ran without browser console errors. The isolated Rainbreak lab still builds.

The reference pine uses 11,428 triangles in the lab and 4,288 in the playable grove. The final descent frame has 153,055 submitted triangles versus 120,343 in the baseline. Looking out from the workshop uses 339,088 versus 100,430 because the view reaches into the densest new grove. These are geometry counts from [matched baseline](evidence/reach-rainbreak-2026-12-03/before-renderer.json) and [updated](evidence/reach-rainbreak-2026-12-03/renderer.json) frames, with no hardware frame-time measurements. Keep the denser models local until there is a measured budget for wider use.
