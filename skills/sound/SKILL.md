---
name: sound
description: Design the soundtrack. Use when building a reel's music bed and effects, syncing sounds to cuts, or mixing. Free tools only, no licensed libraries.
---
# Sound

Half the craft, and the axis where the reference is most predictable: a 88-90 BPM bed, a whoosh or
impact on nearly every cut, a bright thin mix. Copy the density and the sync; beat it on dynamics,
because 1 reel in 31 ever uses silence.

## Rules (numbers in `docs/STANDARDS.md` section 4)

1. Bed at 88-92 BPM, so a beat is 0.65-0.68 s and every cut length in the shot list lands on a
   beat or a half beat.
2. Every cut carries an event within 40 ms: whoosh, tick, impact, click, riser tail. Not every cut
   needs a loud one; every cut needs one.
3. Event density 1.8-2.6 per second. Below 1.8 the picture feels silent under the music; above 2.6
   it becomes a mess of clicks.
4. Spectral target: centroid 2.6-3.2 kHz, under 200 Hz at 7-12% of energy, above 2 kHz at 40-52%.
   This is what makes the genre sound "expensive" on a phone speaker.
5. Music to effect: at the effect's peak it sits 3-6 dB above the bed. Louder and it clips the
   illusion; quieter and the cut has no punctuation.
6. One silence hole per reel, 0.4-0.8 s, placed on the turn, with the music ducked out and back.
   This is the single biggest thing the reference does not do.
7. End on a tail, never a hard cut: 0.5 s of reverb tail past the last frame.

## Implementation, all free

- Music: generate the bed in Python (numpy) as a loop of layered sine/triangle partials with a
  noise-based percussion track, or use a CC0 source. Write the tempo into the file name and the
  shot list so the two cannot drift apart.
- Effects: synthesize, do not download. A whoosh is filtered noise with a rising band-pass; an
  impact is a short exponential-decay sine sweep plus noise burst; a tick is 4 ms of filtered
  noise; a riser is noise with a rising cutoff over 0.6-1.2 s. Twenty lines of numpy each, and
  nobody can claim a licence on them.
- Mix with ffmpeg: `amix` for bed plus effects, `sidechaincompress` to duck the bed under
  narration, `loudnorm=I=-14:TP=-1.0:LRA=9` for phone-ready loudness.
- Sync from data: the same shot list that drives the renderer emits the effect times, so a cut and
  its sound cannot disagree.

## Check

- Compute the onset list of the final mix and the cut list of the final picture, then assert every
  cut has an onset within 40 ms. This is a script, not a listening test, and it should run on every
  render.
- Measure the mix's band energies and centroid and compare to the table.
- Listen once, all the way through, on a phone speaker if possible. The rules describe the mix; only
  listening catches a wrong sound for the picture.
