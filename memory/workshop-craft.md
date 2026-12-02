# Workshop craft and local render range · v0.10.0

On 2 December 2026 the founder asked whether the project had retained knowledge from the reviews. The [inspiration index](inspiration.md) now connects that feedback and the visual references to the decisions and evidence in each checkpoint. The detailed records stay with their experiments.

The preceding review called out generic objects, weak application of references, and distant rendering cost. This pass tests one furnished interior beside the crossing. It borrows the warm light against cool surroundings from [Forever's rain imagery](https://www.youtube.com/watch?v=FBmc2eQunoY), the emphasis on purposeful nearby details from [Mobius's Timber Hearth notes](https://www.mobiusdigitalgames.com/news/taking-on-timber-hearth) and the connection between stonework and terrain from the [Serra de Tramuntana reference](https://whc.unesco.org/en/list/1371/).

The scene combines a weathered lantern, stool, rope-handled chest and painted table with a Genesis repair drawing and leaned timbers. The bridge and workshop share the same aged wood and masonry. Changing plank sample coordinates reduces repeated grain. The supplied models and texture sets are CC0. Their source links and creators ship in [the asset credits](../public/art/bridgekeepers/ASSET-CREDITS.txt). The import keeps the official glTF geometry and downsizes the maps to 512 pixels. The shipped files are local. [Reproducible importer](../tools/import-workshop-art.ps1).

The first renders made the outdoor chest appear to hover. Its height now comes from the ground at its actual position. Three interior fixtures have authored walking footprints. The interior mesh group draws within 13 m and the outdoor props use a 26–29 m hysteresis band. Grass tapers away between 44 and 58 m with shorter batch retention, while rocks cull by spatial batch and the fog softens distant detail. The sky and broad mountain silhouettes are retained.

## Evidence and tradeoff

The eight matched views show a mixed rendering result. At the crossing, submitted triangles fell from 81,126 to 74,870 with 54 draw calls in both versions. The close hamlet view rose from 90,345 to 117,570 triangles as the workshop props came into view. Across the set, totals rose from 753,678 to 770,090 triangles and from 859 to 901 draw calls. The pass moved visual detail toward nearby points of interest while reducing it in five of the eight captures. These counts describe the submitted work. Hardware frame time still needs direct measurement. [v0.9.0 counts](evidence/foliage-2026-12-01/renderer.json) · [v0.10.0 counts](evidence/workshop-craft-2026-12-01/renderer.json).

Eleven world checks, the production build and the extracted ZIP smoke test passed. The browser replay walked through the workshop doorway, crossed in both directions and verified journal recovery after reload. The fixed-view browser sessions rendered the assets without console errors. The model and texture payload is 1.89 MB before archive compression and requests stay local. The ZIP SHA-256 is `79EEFE076E8050D15BD9E7B99E055C15AFDA13A2D7383F402B733E7C95FC56C5`.

[Workshop approach](evidence/workshop-craft-2026-12-01/hamlet.png) · [Worktable close-up](evidence/workshop-craft-2026-12-02/workbench.png) · [Timber crossing](evidence/workshop-craft-2026-12-01/crossing.png).
