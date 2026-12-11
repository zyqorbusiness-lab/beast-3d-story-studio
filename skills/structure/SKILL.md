---
name: structure
description: Cut the reel. Use after the story beat sheet, to turn beats into a shot list with lengths, cut times and caption timing that match the measured rhythm of the genre.
---
# Structure

Structure is the shape of time: how many shots, how long each, where the long holds are, where
the captions land. The reference gets this right more often than it gets story right, so the
measured rhythm here is worth copying; the pacing decisions are not.

## Rules (numbers in `docs/STANDARDS.md` section 2)

1. Runtime 40-65 s. 24-40 shots. Median shot 1.0-1.8 s.
2. The distribution matters more than the mean: p10 at or under 0.5 s, p90 at or over 3.0 s. A
   reel where every shot is 1.2 s reads as machine-made even if the average is correct.
3. One hold of 3 s or more per 8-10 shots. Holds go on the payoff and the turn, never on the
   opening.
4. Cut on the music grid: at 90 BPM a beat is 0.667 s, so cut lengths snap to 0.667, 1.333, 2.0 or
   2.667 s. A cut 40 ms off the grid is audible.
5. First 1.5 s: subject and question, no logo, no title card.
6. Last 3 s: resolution image held, then the card. The card never replaces the resolution.
7. Captions: one per shot, 2-6 words, lowercase, entering 0.1 s after the cut and leaving with it.

## Implementation

- Build the shot list as data, not as code flow: an array of `{t, len, beat, caption, visual,
  camera, light, sound, why}`. The renderer reads it and calls each shot's build and camera
  function with local progress 0-1.
- Snap lengths to the grid at build time and report the snapped values, so the render and the
  sheet agree.
- Enforce the distribution with a check in `tools/verify.py`: it already fails a reel whose p90 is
  under 3 s, which is what catches a flat cut.
- Captions are DOM, not painted into WebGL: crisper text, and they can be animated per word
  without re-rendering the 3D.

## Check

`python3 tools/verify.py out/<reel>.mp4` must PASS shots, med_shot, p10, p90 and cuts_min. Then
look at the contact sheet: the rhythm should be visible as uneven spacing, not a metronome.
