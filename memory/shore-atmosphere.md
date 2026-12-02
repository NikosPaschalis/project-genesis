# West-bank visual pass · v0.8.0

The founder found the earlier world sparse, repetitive, and flat at walking distance. This pass tests one continuous view from the overlook through the grove into a small settlement, with the crossing as the next destination. The forest frames the basin and the lit workshop gives the descent a closer place to investigate.

## References and decisions

- [Campo Santo’s Firewatch art talk](https://media.gdcvault.com/gdc2015/presentations/Ng_Jane_The_Art_Of.pdf) demonstrates the importance of tree silhouettes, atmospheric layers, and spending surface detail where players can look closely. Translate that into angular conifers on dry ground, pale-barked broadleaf trees nearer water, and bands of ferns underneath.
- [Blizzard’s Hallowfall overview](https://worldofwarcraft.blizzard.com/en-gb/news/24125258/explore-the-zones-and-dungeons-of-the-war-within) suggests tying a landscape to a visible source of light. The low sun, cloud cover, lake glints, and fog density now share the same slow weather cycle. The workshop lantern anchors the near view.
- [Mobius Digital’s Timber Hearth development notes](https://www.mobiusdigitalgames.com/news/taking-on-timber-hearth) show how silhouettes, light and surface detail distinguish terrain, routes, and points of interest. The bridgekeepers’ lanes are open and the accessible workshop uses a porch, lamp, bench and visible tools to read as a place with a purpose.

All new scenery, geometry and texture artwork is original to Genesis. The seeded [surface textures](../src/surface-art.js) are drawn to canvases locally and applied as color maps for ground, bark, plaster, wood and masonry. The [grove](../src/shore-grove.js) uses instanced trunks, canopies and ferns. Roofs and walls are [batched by material](../src/bridgekeepers.js). The static sun shadow map is reused each frame. [Lake mist](../src/lake-mist.js) combines horizontal and low upright layers. Reduced motion holds their state still.

## Review

Matched 880×550 views compare the packaged [v0.7.0 overlook](evidence/shore-atmosphere-2026-12-01/overlook-v0.7.0.png) and the [v0.8.0 overlook](evidence/shore-atmosphere-2026-12-01/overlook.png). The [under-canopy view](evidence/shore-atmosphere-2026-12-01/woodland.png) shows separated trunks and undergrowth. The [settlement approach](evidence/shore-atmosphere-2026-12-01/hamlet.png) and [workshop interior](evidence/shore-atmosphere-2026-12-01/workshop.png) show surface detail at walking distance. Compare [clear weather](evidence/shore-atmosphere-2026-12-01/crossing.png) and [thicker mist](evidence/shore-atmosphere-2026-12-01/crossing-mist.png) from the same crossing pose. The captures use a fixed clock under reduced motion to make the weather comparison reproducible.

The first render exposed a reserved GLSL identifier that passed the Vite build but prevented mist from rendering. Browser console monitoring detected it. The art review also prompted a raised workshop floor, matched ramp collision, clearance for rocks and grass, more room beneath the conifers, and stronger low mist near the crossing.

The production build and ten world checks passed. The fixed-view browser capture completed with no console or page errors. The input replay entered and left the workshop, crossed the basin in both directions, and recovered observations on reload. An earlier replay was interrupted by a Vite hot reload during editing. The final replay ran on stable sources. The extracted ZIP launched and passed the production smoke test.

Across eight views the renderer submitted 55–252 draw calls and 104,302–167,782 triangles. These counts describe the submitted frame. Device performance and first-time route choice need direct play evidence. [Renderer counts](evidence/shore-atmosphere-2026-12-01/renderer.json).

The archive SHA-256 is `2FD801F3B4ECEE961D1296A59F90692CF8B5FF1958078FF62504F8A6F8537E2B`.
