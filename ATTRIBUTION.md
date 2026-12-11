# Attribution and licences

This repo stands on other people's work. This file says exactly what came from where, and the
licence each piece carries. If a file is adapted from elsewhere, its header repeats the source and
licence, so the information travels with the code.

## claude-animation-skills, by Artem Novitckii

MIT License, Copyright (c) 2026 Artem Novitckii. The full text is in
`licenses/claude-animation-skills-MIT.txt`. The archive was supplied by the repo owner on 2026-12-11.

| file here | from there | what changed |
|---|---|---|
| `modules/textures.mjs` | `skills/zach-d-films/engine/src/textures.js` | renamed to .mjs, header added |
| `modules/anim.mjs` | `skills/zach-d-films/engine/src/anim.js` | renamed to .mjs, header added |
| `modules/env.mjs` | `skills/zach-d-films/engine/src/main.js`, the studio environment and softbox PMREM setup | extracted into a function with options; sky shader kept, panel intensities exposed |

What we took, and why it beats what we had: deterministic procedural canvas textures (steel, wood,
fabric, skin, chainmail) instead of flat colours; a material library on MeshPhysicalMaterial with
sheen, clearcoat and bump; an easing, keyframe and IK helper set; and a studio environment built
from emissive softbox panels baked through PMREM, so metal and glass reflect something real.

What we did not take: their renderer (ours has no npm dependency), their voice pipeline (we run
Piper locally), and their skill prose. `docs/STANDARDS.md` and the verification tools are ours.

## three.js

MIT License, Copyright (c) 2010-2024 three.js authors. `engine/three.module.js` and `engine/jsm/` are
unmodified copies from three 0.169.0, vendored so the renderer runs offline. Licence text in
`engine/vendor/THREE-LICENSE.txt`.

## Reference study

`studies/segmentzerostories/` contains measurements of 31 public reels and no media from them. The
numbers were produced by `tools/measure_reference.py` on files the repo owner downloaded. Nothing
from those reels is redistributed here.
