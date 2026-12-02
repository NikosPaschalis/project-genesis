# Founder water references

2 December 2026. Inspected all six files in the founder's local `water_ideas/` folder. Chromium decoded the AVIF into a temporary review frame. The source images are local reference material. The notes identify them by filename so they remain traceable without distributing the files.

| Supplied image | What the image shows | Application to Genesis |
| --- | --- | --- |
| `902019500_1149712397518954_8937431040505847063_n.jpg` | The lower frame shows a settlement broken up in the water at a low angle. The upper frame reads as a cutaway below the surface. The framing and waterline differ, so the two images cannot establish how much quality changed under equal conditions. | Use the lower frame as a target for legible, interrupted silhouettes. Check the same shore both at standing height and near the waterline in Genesis. |
| `P2CGWTGKWW2W1789247712617.jpg` | The dock posts continue into dark water, and warmer timber colors remain discernible near the reflection. The open water is quiet and much darker than the sky. | Place reflected forms where their contact is visible. The color and reflectivity of a shaded inlet can be very different from an exposed lake. |
| `FOU74XKXWD931789247935672.webp` | A sheltered fantasy pool uses broad, low-contrast ripples. One local ring and a few bright accents interrupt the quiet water. The overhanging trees and purple haze establish scale. | Keep calm water quieter than its setting. Use conspicuous rings and light accents where they lead to an event or object. |
| `RLMTVX61QGEW1789247709428.avif` | Moving-looking coastal ridges break around the island. Pale contact traces collect along only parts of the orange bank, and the pier posts give the surface a clear height. | Tie the surface response to the actual edge and the body's exposure. Test an intermittent shallow edge on the lake. Reserve stronger foam and displacement for an exposed shore. |
| `images.jpg` | A bright sun and a broken band of warm glints share a direction. The nearby troughs stay green and dark, while distant water and cliffs converge into haze. It matches the earlier published daylight still. | Preserve the clear-weather light path and fade detailed wave shading into the distance. Use the exposed sea as a reference for scale and light rather than a lake wave preset. |
| `CB9ZES4LYT851789247719066.webp` | A blue forest uses overlapping trunks and canopy masses for depth. Green patches on the ground remain distinct where light reaches through. | Keep for the vegetation and atmosphere work. Distant haze can simplify depth layers while the foreground retains local color and contrast. |

The dock and purple pool filenames also appear in a published Forever gallery. The small sunset image matches the daylight still examined during the [lake water study](lake-water-study.md). The gallery and screenshots establish visual references. They do not determine implementation details, and the supplied collage's labels were not independently verified. [Forever gallery](https://leschroniquesdazeroth.fr/actualite/wow-forever-toutes-les-infos-sur-cette-version-alternative-de-classic) · [Blizzard's published water still](https://cdn.mos.cms.futurecdn.net/ipbxDwKGXuDRphQD8gN9mE.jpg)

## Bank response test

The two useful variables are the viewing angle and the distance from the bank. **Low water view** drops the camera from 1.59 m to 0.61 m above the ground along the same walking line. The pitch changes with the camera so the shore remains in the frame. Use the same height and walk position for each water comparison.

The **Bank response** setting reuses the **Reflections** material and its half-resolution mirrored render. One uniform reduces procedural normal variation in shallow water and adds a broken strip of subdued light in the thinnest band of water. The shader takes its depth from the same analytic bank profile as the terrain. There is no separate foam texture, hydrodynamic simulation, or additional render pass. This is a joint visual test of two adjustments, so the render alone cannot attribute a preference to one of them.

| Study | Matched captures |
| --- | --- |
| Standing above the shore | [Reflections](evidence/water-ideas-2026-12-02/standing-reflections.png) · [Bank response](evidence/water-ideas-2026-12-02/standing-bank-response.png) |
| Low view | [Reflections](evidence/water-ideas-2026-12-02/low-reflections.png) · [Bank response](evidence/water-ideas-2026-12-02/low-bank-response.png) |
| Original survey stake placed at the waterline in the same low view | [Depth + sky](evidence/water-ideas-2026-12-02/low-marker-depth.png) · [Reflections](evidence/water-ideas-2026-12-02/low-marker-reflections.png) |

The bank response slightly quiets the thin edge above the submerged chips. It makes a smaller difference than dropping the viewpoint, which brings the reed reflections and the boundary of the shallows into clearer view. The shore marker isolates another variable. With **Depth + sky**, the stake seems to hang just above the water, with a faint transmitted base. With **Reflections**, the darker inverted shape connects directly to the stake at the surface and makes the contact read immediately. The study keeps the original reflection treatment as the lab default and exposes the two tests as options. The marker is a diagnostic object for the lab.

**Reusable art rule.** Decide what the water contacts and what the player can see reflected before tuning wave detail. At standing height check submerged material and the dry-to-wet edge. At grazing angles check whether shapes remain legible in reflection. Set the lake, sheltered pool and exposed shore apart by their wave energy and the sources of their brightest marks. The larger and more active surface can wait for a place where those waves belong.

Reproduce the views with `node tools/capture-threshold.mjs http://127.0.0.1:5173/experiments/threshold/ releases/water-ideas-final`. The match holds the weather and walk position constant. These are author observations from one small scene and one browser renderer.
