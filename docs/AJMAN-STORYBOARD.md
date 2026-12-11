# Ajman: the ship that floats

A 30 s vertical short about the ship filmed off Ajman Beach on 25 November 2026, built entirely in code.

## Verified facts

Every claim below is from one of these two sources. Nothing else goes in the video.

- India Today, 4 Dec 2026, "Is that ship floating above the ocean? Bizarre visual seen off UAE coast explained
  superior mirage" — https://www.indiatoday.in/science/story/is-that-ship-floating-above-the-ocean-bizarre-visual-seen-off-uae-coast-explained-superior-mirage-3053680-2026-12-04
  - captured off **Ajman Beach**, UAE, on **25 November**, by **Jaseel Azeez**, a Dubai-based photographer
  - the sight is a **superior mirage** during a **temperature inversion**
  - normally air gets colder with height; in an inversion a layer of warmer air sits above colder, denser
    air near the sea surface
  - light from a distant object bends (refracts) **toward the colder, denser air**, which changes the
    object's apparent position and makes it appear **higher than it is**
  - superior mirages can also make distant objects appear **stretched, compressed or inverted**
  - the article's own caption calls the clip "a Fata Morgana"; the body calls it a superior mirage. The
    script uses **superior mirage** as the general term, which is correct, and does not claim Fata Morgana.
- Superior mirage (overview) — https://en.wikipedia.org/wiki/Superior_mirage

Do not say the ship was "in the air", do not give a distance, a height, or a temperature, and do not name a
cause the sources do not state. The script makes no number claims at all.

## Voice

Piper, `en_US-ryan-high`, generated locally and free. Lines are in `scenes/ajman/vo2/line1..7.wav`, 48 kHz mono.
Measured lengths, which is what the shot timings are built on:

| line | text | length |
| --- | --- | --- |
| 1 | This ship is not floating. | 1.38 s |
| 2 | It was filmed off Ajman Beach on the twenty fifth of November. | 3.38 s |
| 3 | The sea is cold. The air just above it is warmer. That is the whole trick. | 4.16 s |
| 4 | Light from the ship bends as it climbs, toward the cold, dense air. | 3.68 s |
| 5 | So the ship you see is not where the ship is. The air lifted it, and stacked a copy above it. | 4.92 s |
| 6 | This is a superior mirage. The inverted copy is the giveaway. | 3.96 s |
| 7 | Nothing is floating. The air is showing you the same ship twice. | 3.74 s |

25.22 s of speech. With the gaps below the cut is 30.0 s.

## Shot list

Line starts: 0.8, 2.6, 6.4, 10.95, 15.05, 20.4, 24.75.

| # | time | line | picture | module / camera | must be true on screen |
| --- | --- | --- | --- | --- | --- |
| S1 | 0.0-2.4 | 1 | wide, ship suspended over the sea, hazy air, slow push | mirage, 1.2 km, 11 deg lens | the hull has no contact with the water; the inverted stack sits above the ship |
| S2 | 2.4-6.2 | 2 | the same water at dawn, ship sitting normally on the sea, foam at the bow | ship + water, low hero, 26 deg | the ship reads as a real 120 m hull: name, draught marks, railing, wake |
| S3 | 6.2-10.7 | 3 | water level, sun glitter path, thin heat shimmer along the horizon | water + sky, camera 2 m above the swell | glitter path is continuous; the horizon line shimmers without wobbling the whole frame |
| S4 | 10.7-15.0 | 4 | medium shot, the ship's waterline breaking into a bright band | mirage at half strength, 500 m | the band starts at the waterline and grows upward; the ship itself stays sharp |
| S5 | 15.0-20.1 | 5 | wide, mirage at full strength, inverted copy clear above the ship | mirage, 1.2 km | two ships, one inverted, one seam, water visible under the hull |
| S6 | 20.1-24.4 | 6 | close crop on the seam: containers, then their inverted twins | mirage, 900 m, 18 deg | the inversion is legible as an inversion, not a blur |
| S7 | 24.4-30.0 | 7 | pull back, ship alone, caption, fade | mirage, drifting out | the ship returns to the water as the band weakens |

Cut rhythm: the reference account cuts every 1.17 s median, 30.8 cuts a minute. This board runs 7 shots in
30 s, which is slower on purpose: each shot has to be read, and the mirage is the subject.

## What exists and what does not

Built and checked: ship, water, sky, light, post, shot modules; the mirage pass; frames S1, S2, S5, S6 in
the current look.

Not built yet: S3 (water-level heat shimmer), S4 (half-strength band), the caption layer, and the audio bed
for this cut. The beach itself is never shown, which is deliberate: we cannot shoot Ajman, so the film stays
on the water where the effect is.

## Render budget

30.0 s at 24 fps = 720 frames. Measured on this machine, 1080x1920 with the post chain and the mirage pass:
about 3 s a frame, so roughly 36 minutes for a full pass. That is why the storyboard goes to the user before
the render starts.
