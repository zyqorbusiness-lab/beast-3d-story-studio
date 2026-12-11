---
name: colour
description: Grade the reel. Use when choosing a palette per shot, lighting colour, or fixing a washed out or muddy render.
---
# Colour

Colour in this style is not a filter, it is a decision made per shot and held for the whole shot.
The reference holds a warm key against a cool ambient and never drifts across a reel.

## Rules (numbers in `docs/STANDARDS.md` section 5)

1. Three colours covering at least 75% of pixels per shot, plus one accent under 8%. Measure it,
   do not eyeball it.
2. Mean shot luminance 0.35-0.55, mean saturation 0.35-0.50. The reference sits at 0.40 and 0.44;
   outside these bands the reel looks either crushed or washed.
3. Key 2700-3400 K for golden hour, 5200-6500 K for overcast or night. Fill and ambient go the
   other way: warm key with cool ambient, or the reverse, and the split holds for the shot.
4. Key to fill 3:1 to 6:1. Flat lighting is what makes a render look like a preview.
5. Grade drift across the reel: at most one stop of exposure and 8 degrees of hue between the first
   and last shot. Drift is a tool for a time jump, not for variety.
6. Black point between 0 and 0.03, never crushed, never lifted grey.
7. Author colours as sRGB hex and convert once, in the material. Using sRGB values as linear makes
   every colour brighter and flatter than intended, which is the single most common cause of a
   washed sky.

## Implementation

- `new THREE.Color(0x2f6ea8).convertSRGBToLinear()` for every colour that goes into a uniform or a
  shader; `THREE.ColorManagement` handles material colours but not your own uniforms.
- `renderer.toneMapping = THREE.ACESFilmicToneMapping`, exposure 0.9-1.1. Exposure is the only
  global knob: fix it once per reel and do not touch it per shot.
- Sky: a two-stop vertical gradient from horizon colour to zenith colour, in linear space, with the
  horizon colour matching the fog colour exactly.
- Grade in the final pass: a vignette that darkens the corners by 10-18% and a saturation trim
  toward 0.44, applied to the whole reel, not per shot.

## Check

`tools/verify.py` prints the top three colours and their coverage for sampled frames, plus mean
luminance and saturation against the bands. A shot whose top three colours cover under 75% is
visually noisy and should be simplified before the next render.
