# Beast 3D Story Studio

A skill and engine for building 40-65 second 3D story shorts in code: the class of video where a
low-poly diorama acts out one historical or physical fact, with word-by-word captions, designed
sound and a calm camera.

Everything here runs on free tools. No paid API, no watermark service, no crack, no GPU required.
The renderer is headless Chrome plus ffmpeg, both free, and the frames are deterministic: the same
scene always produces the same file.

## What this is built on

31 reels from one reference account were downloaded and measured frame by frame: shot lengths,
cut times, palettes per shot, luminance and saturation curves, camera drift, audio onsets, tempo,
spectral balance. The numbers live in `studies/segmentzerostories/POSTS.md`. Every rule in
`docs/STANDARDS.md` traces to one of those measurements or to a stated reason for beating it.

The study's headline numbers: median shot 1.17 s across 684 shots, about 31 cuts a minute, a
88-90 BPM bed with cuts on the grid, a bright mix with a deliberately thin low end (9.3% of energy
under 200 Hz), and a mean shot luminance of 0.40. The reference's weakness is not its pictures, it
is its story: 1 of 31 reels ever uses silence, and its middle beats are a list of facts rather
than an escalation. Both are fixed here, and both are written down as rules rather than taste.

## Layout

```
docs/STANDARDS.md          the frame-level bar, all seven axes, with numbers and how each is checked
skills/story/              beat sheet and shot list: one fact, one turn, seven beats
skills/                    the seven axis skills (depth, structure, movement, sound, colour, texture, motion)
engine/render.mjs          deterministic frame renderer: scene dir -> PNG frames -> mp4
engine/jsm/                three.js addons used by the renderer (bloom, depth of field, grain)
scenes/                    one directory per short: index.html plus its scene modules
tools/                     measurement and verification scripts
studies/segmentzerostories the measured record of the reference account
```

## Quick start

```bash
# render a scene to frames and an mp4 (needs node 22+, google-chrome, ffmpeg)
node engine/render.mjs --scene scenes/sample --out out/sample --fps 24 --dur 45

# measure a reference video the way the study did
python3 tools/measure_reference.py reference.mp4 --out measured.json
```

`scenes/*/index.html` must define `window.renderFrame(t)` and set `window.READY = true` when the
scene is built. The renderer calls it once per frame with the exact time, screenshots the canvas,
and encodes the sequence. Nothing is captured in real time, so a slow machine produces the same
file as a fast one.

## Honest status

- Measured study of the reference account: done, 31 reels, numbers in `studies/`.
- Renderer: working, tested end to end on this machine (48 frames, 540x960, encoded to mp4).
- Standards and story skill: written.
- Axis skills: in progress.
- Sample short rendered with this skill and inspected frame by frame: not yet. Until that exists,
  this repo makes no claim about the quality of its own output.

Claims in this repo are limited to what was measured or rendered here. Where something is
untested it says so in the file that would otherwise imply it.
