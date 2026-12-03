# Project Genesis

**The Quiet Reach** is the first playable expedition. Explore a mountain basin, stop at sites that catch your attention, and record your observations in the field journal.

## Play locally

With Node.js 22.12+ and npm, open this repository and run:

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. For production, run `npm run build` and then `npm run preview`. The game needs WebGL 2. All runtime assets are bundled locally.

| Input | Action |
| --- | --- |
| W A S D | Walk |
| Drag | Look |
| Left / Right arrow | Turn |
| Page Up / Page Down | Look up or down |
| Shift | Move faster |
| E or tap the prompt | Examine a nearby site you are facing |
| J or Journal | Open field journal |
| Esc | Dismiss the field note or close the journal |
| Touch directional pad | Walk on a touch screen |

Sound is opt-in. The journal, position and viewing direction stay in the current browser profile when storage is available. Choose **Continue the expedition** to resume where you left off. Use **Return to overlook** in the journal to reset your position while retaining observations. Saves belong to the address you play on, including its port.

Clouds and showers move through the Reach while the sun and moon follow a four-minute, 24-second cycle. For a repeatable weather sequence, add `?seed=378` to the play address. Add `&time=21` to start that same sequence at nine in the evening. Reduced motion holds the sky and weather still. An older saved position beyond the compact boundary opens at the overlook with your observations available in the journal.

## Verify the expedition

```sh
npm run test:world
npm run build
CHROMIUM_PATH=/path/to/chromium npm run test:browser
CHROMIUM_PATH=/path/to/chromium npm run test:east-bank
CHROMIUM_PATH=/path/to/chromium npm run test:continuity
```

The world checks exercise traversal, geometry, sound parameters, journal visibility, and saved-position validation without a browser. The browser suites start their own local servers. The first exercises the original route, keyboard and touch input, and journal persistence. The east-bank replay crosses in both directions and checks the expanded journal with an older save. The continuity check exercises movement, reload, return to the overlook, restoration on the crossing, damaged saves and unavailable storage. Set `GENESIS_CAPTURE_DIR` to save browser frames. Run the build before capturing into `dist`, because each build clears that directory.

The browser suites and fixed-view capture tool look for installed Edge, Chrome or Chromium. Set `CHROMIUM_PATH` when you need an explicit executable, for example in Windows PowerShell: `$env:CHROMIUM_PATH = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'`.

## 0.10.0

The bridgekeepers’ workshop has new furnishings, a repair drawing, and a weathered lantern. Look closely at the timber deck, masonry and worn paving. Small scenery draws closer to the player. The distant landmarks still frame the basin.

## 0.9.0

The overlook opens up toward the far landmark, groves extend along both banks, and grass grows in pockets and bends in the breeze. Vegetation uses less detail farther from the player.

## 0.8.0

The west-bank descent passes through a grove and a small settlement by the crossing. Look for an open workshop, textured ground and buildings, long shadows in the grove, and mist that comes and goes over the basin. Reduced motion holds the weather still.

## 0.7.0

The west bank has a new landmark to look for on the way down from the overlook. Examine it up close and the field journal can connect it to another observation. Existing expedition saves carry forward.

## 0.6.0

Your expedition now remembers where you paused and which way you were looking. The arrival screen offers to continue your journey. Returning to the overlook also becomes your next starting point. Existing field journals carry forward, and an unusable saved position starts you at the overlook.

Position is saved every two seconds while exploring and when leaving the page or opening the journal. Closing the browser abruptly can lose the last moments of movement. Browser storage must be available to resume a later visit.

## 0.5.0

The Quiet Reach has a second way across the basin and a trail along the far shore. A new landmark is visible from the descent, and close observation there can change what you see. The journal follows your own route and can bring related observations together. Ambient sound is still optional.

Existing journal entries carry forward. Play requires WebGL 2. Some scenery can be walked through, and rendering speed varies by device.

## 0.4.0

The inland route is easier to follow through the standing stones. Page Up and Page Down let keyboard players look vertically, and the Examine prompt responds to vertical aim. Existing journal entries remain available.

## 0.3.0

The basin now has a short inland route that splits off from the shore and rejoins at the headland. It adds a change in elevation, a new view across the water, and an optional field observation. The original shore route remains available. Observation props block movement. Other scenery, including trees and larger ruins, can still be walked through. Device performance varies with WebGL support and graphics acceleration.

## 0.2.0

Field observations first appeared alongside the landscape, with the full journal available separately. Look toward a nearby trace to examine it. The revision replaces floating markers with details on the objects themselves and adds physical cues along the shore. The three original observation props gained collision.

Version 0.1.0 is the original expedition checkpoint.

## Package a playable release

Run `npm run release -- /path/to/output`. Packaging uses the built-in `tar.exe` on Windows, or `zip` and `unzip` on other systems. This builds the expedition and creates a ZIP with a dependency-free Node launcher, local instructions and third-party notices. Extract the ZIP and run `node serve.mjs` from its directory to play at `http://127.0.0.1:4173/`. To check the extracted production build with that launcher, run `CHROMIUM_PATH=/path/to/chromium npm run test:release -- /path/to/extracted-archive`.

Read [the constitution](CONSTITUTION.md) and [founder amendments](CONSTITUTION-AMENDMENTS.md) for the governing principles. Read [the memory index](memory/index.md) for project continuity and evidence.
