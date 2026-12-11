# The frame-level bar

These are the numbers a render is checked against. They come from measuring 31 reels of the
reference account (see `studies/segmentzerostories/POSTS.md`), then raising the parts the
reference does badly. Where a rule beats the reference, it says so and why.

Everything here is checkable on the output. If a rule cannot be measured on a rendered file,
it does not belong in this file.

## 1. Depth

| rule | value | how it is checked |
|---|---|---|
| distinct z-layers per shot | 3 minimum (foreground, subject, background) | frame review: each layer must be separable by parallax or focus |
| foreground occluder | at least 1 in every 3 shots | a near object crossing frame edge, blurred |
| camera distance to subject | 4.0-7.0 units at 34-40 deg fov on a 9:16 frame | scene file: `camera.position.length()` |
| depth of field | focus on the subject, background blur radius 1.5-4 px at 1080 wide | BokehPass aperture 0.0002-0.0005 |
| horizon line | never dead centre; between 0.28 and 0.45 or 0.55 and 0.72 of frame height | frame review |
| atmospheric depth | fog or graded haze on anything past 20 units | scene file has fog with near/far set |

The reference leans on flat dioramas with a wide depth of field: subject and background are
equally sharp, which reads as toy. Depth is the first axis we beat it on, and the cheapest:
focus falloff plus one blurred foreground element per three shots.

## 2. Structure

| rule | value | why |
|---|---|---|
| runtime | 40-65 s | reference median is 59 s; under 40 the setup gets rushed |
| shot count | 24-40 | reference median shot 1.17 s across 684 shots |
| shot length mix | median 1.0-1.8 s, p10 <= 0.5 s, p90 >= 3.0 s | a flat rhythm is the tell of a machine edit |
| hold | one 3 s+ hold per 8-10 shots | the eye needs somewhere to land |
| first frame | the subject and the question in the first 1.5 s, no logo, no title card | reference does this; it is correct |
| last 3 s | resolved image, no new information | reference wastes its last 3 s on a CTA card; we keep the CTA but put the resolution before it |
| caption lines | 1 line per shot, 2-6 words, lowercase | measured: reference runs one short line per shot |
| captions per minute | 45-60 | one per ~1.2 s of shot |

The reference's own weakness, stated plainly: its beats are a list of facts, not a story with
escalation. `skills/story/SKILL.md` exists to fix that, and it is the single biggest gap we can
close.

## 3. Movement

| rule | value |
|---|---|
| camera move per shot | exactly one, never two at once (no dolly + pan + roll) |
| move speed | 0.4-1.2 units/s of travel, or 1.5-6 deg/s of orbit |
| ease | ease-in-out on every move, never linear start or stop |
| move length | the move spans the whole shot, no mid-shot direction change |
| handheld | none. This is a camera on a rig, not a phone |
| cut continuity | camera never crosses the 180 degree line between adjacent shots |
| push-in | used for reveals, 4-12% scale over the shot, not more |
| whip | a pan that covers 20-40 deg in 0.3-0.5 s, used at most once per 15 s |

Reference pans measured at 3-9 px per frame at 360 px wide, which is a slow drift, not a move.
That is fine, and it is what makes it feel calm, but it never uses a real move for emphasis.

## 4. Sound

| rule | value | source |
|---|---|---|
| tempo | 88-92 BPM bed | measured: 176-179 detected, a doubled 88-90 |
| cut sync | every cut lands within 40 ms of a beat subdivision | measured onset density 2.24/s |
| sound event density | 1.8-2.6 events/s | measured |
| spectral centroid | 2.6-3.2 kHz | measured median 2948 Hz |
| low band (<200 Hz) | 7-12% of energy | measured 9.3%: the reference is deliberately thin down low |
| high band (>2 kHz) | 40-52% | measured 47.9% |
| music vs effect | effect transient must sit 3-6 dB above the bed at its peak | frame-accurate mix check |
| silence | at least one 0.4-0.8 s hole per reel, at the turn | reference: 1 of 31 reels uses silence. This is the cheapest place to beat it |
| final 0.5 s | tail, no hard cut | reference cuts dead |

## 5. Colour

| rule | value |
|---|---|
| palette per shot | 3 colours covering >= 75% of pixels, plus one accent under 8% |
| mean shot luminance | 0.35-0.55 (reference: 0.40) |
| mean shot saturation | 0.35-0.50 (reference: 0.44) |
| key light colour temperature | 2700-3400 K for golden hour, 5200-6500 K for overcast |
| key to fill ratio | 3:1 to 6:1, never flat |
| warm/cool split | key warm, ambient cool, or the reverse, held for the whole shot |
| grade drift across the reel | at most 1 stop of exposure and 8 degrees of hue shift from first to last shot |
| black point | never crushed to 0, never lifted above 0.03 |
| authoring | all colours written as sRGB and converted to linear once, at the material |

## 6. Texture

| rule | value |
|---|---|
| material count per shot | 2-4 distinct materials, no more |
| roughness spread | at least one surface under 0.35 and one over 0.75 per shot |
| micro-detail | every large flat surface carries grain, noise, or a normal map |
| specular | at least one specular hit visible in the frame, from the key |
| flat shading | allowed for stylised foliage and terrain, not for anything the camera holds on |
| grain | 1.5-2.5% luminance grain in the final pass, never more |
| scale consistency | a texture's feature size must stay within 2x of the subject's feature size |

## 7. Motion (of things, not the camera)

| rule | value |
|---|---|
| easing | cubic or quintic ease-out for arrivals, ease-in for departures, never linear |
| settle | every moving object overshoots by 3-8% then settles, or arrives with a decel tail |
| secondary motion | any object that stops drags one secondary element for 4-10 frames |
| motion blur | 180 degree shutter equivalent: 0.5 frame of blur at 24 fps |
| weight | a heavy object moves slower and settles harder than a light one; nothing floats |
| entrance | objects enter from outside frame or from behind an occluder, never fade in from nothing |
| overlap | actions overlap by 2-4 frames, never all starting on the same frame |

## What is checked before a render is called done

1. `python3 tools/verify.py out/sample.mp4` measures luminance, saturation, palette, shot lengths,
   cut times and audio onsets on the actual output and compares them to the tables above.
2. A contact sheet of every 0.5 s is inspected by eye against section 1 and 6.
3. The audio is checked for cut sync: every cut within 40 ms of an onset.
4. Anything that failed is listed in the render report. A check that did not run is listed as
   NOT RUN, never as a pass.

## Module: ship (modules/ship.mjs)

A freighter is not a box with a tower. The silhouette reads by plating, sheer and proportion.

- Hull is lofted from at least 40 cross-sections. Bow taper, stern taper, topsides flare and a
  narrow keel are separate parameters, so the shape is changed by numbers, not by editing vertices.
- The shell is one continuous surface. No seams, no interior faces, no gaps at the waterline.
- Normals face out. A shell whose winding disagrees with its normals renders as black paint no
  matter how bright the light is; the loft reverses its triangles for this reason.
- Two-tone paint: boot topping below the waterline, hull paint above, split at the design waterline.
- Superstructure, funnel and container stack sit in proportion to the hull: deckhouse about a
  quarter of the length, containers filling the forward deck, funnel above the house.
- Do not put a roughness map on the hull paint. The procedural steel map drives roughness toward
  zero and the hull turns into a dark mirror. Bump from the same map, roughness by value.
- Check: render one frame at 1080x1920 from a three-quarter view and confirm the hull reads as
  steel, the boot topping is visible at the waterline, and the deck and containers are lit.

## Module: sky (modules/sky.mjs)

- Gradient dome with at least three stops, warm at the horizon. A single two-colour lerp reads as a
  render, not a sky.
- Sun disc and halo are added after the horizon haze. Drawn before, the haze mixes over the disc and
  the sun disappears exactly where it matters most.
- The cloud deck is a procedural fbm projected onto a plane above the camera, faded out near the
  horizon so clouds never glue themselves to the waterline.
- The horizon haze colour must equal the ocean shader's haze colour. Two different values draw a
  visible seam along the waterline.
- The sky sphere must sit inside the camera's far plane. A dome beyond the far plane is clipped and
  silently leaves the gradient flat.
- Check: render one frame and confirm the horizon has no seam, and that a sun disc is present when
  the sun is inside the frame.

## Module: water (modules/water.mjs)

- Gerstner waves in the vertex shader with analytic normals, plus per-pixel detail normals. Vertex
  normals alone facet into bright stripes at the camera's grazing angles.
- Foam collar is an ellipse along the ship's own axes, not a circle around its centre.
- The ship's forward axis matters: the wake is drawn astern of the heading. Get the sign wrong and
  the wake runs ahead of the bow, which looks absurd but is easy to miss in a still.
- Foam needs at least two noise scales and a distance fade, or it reads as speckle at phone size.
- Aerial haze toward the horizon must match the sky module's horizon colour.

## Module: light (modules/light.mjs)

- Four lights, not one: key (the sun, shadow casting), rim from behind the subject along the sun,
  cool sky fill from the opposite side, and a warm sea bounce from below. The rim is what separates
  the hull from the water; without it a backlit ship dissolves into the sea.
- Two presets, because the look needs two: `backlit` for hero and turn shots (sun in frame, glitter
  path, silhouette with a rim), `sidelit` for inserts where the plating has to read.
- The shadow camera is fitted to the subject's radius, not left at the default. A default frustum on
  a 120 m ship either misses it or wastes the map on empty water.
- Shadow bias and normal bias are set. Without them a curved shell shadows itself and reads as black
  paint, which looks exactly like a material bug.
- Check: render one frame per preset and confirm the hull separates from the water and no face is
  clipping to white.

## Module: post (modules/post.mjs)

- Order: render, bloom, one grading pass, colour-space output.
- One grading pass does lift/gamma/gain, saturation, split tone (cool shadows, warm highlights),
  vignette, animated grain and slight chromatic aberration. Each effect is small; together they stop
  the frame reading as a raw render.
- The bloom threshold sits above the sky's average brightness, so only the sun and specular glints
  bloom, not the whole sky.
- Grain is animated per frame from the frame time, or it reads as a dirty lens.

## Module: shot (modules/shot.mjs)

- The camera follows a shot list: window, start and end position, start and end look-at, easing,
  optional handheld drift. Cut points are data, so a 1.17 s median cut rhythm is a parameter.
- Camera setups are functions of the subject, not fixed coordinates, so a different ship or scene
  still frames.
- Framing rules that matter at phone size: subject off centre on a third, sky above and water below,
  horizon in the upper third for a low shot, and no limb cut by the frame edge unless it is meant.
- A portrait frame has a narrow horizontal field, so a broadside 120 m ship needs roughly 700 m of
  distance at a 28 degree lens to fit. Cutting the bow at the edge reads as a mistake, not a choice.
- Inserts need a subject in frame: hull plating, a name on the bow, the deckhouse windows. A close
  camera pointed at nothing is worse than no insert.
- Two light presets are switched per shot, so the cut between a backlit hero and a side-lit insert is
  part of the rhythm rather than an inconsistency.
- Check: render one frame per shot and confirm the subject is inside the frame, off centre, and lit
  by the intended preset.

## Scale cues

A 120 m hull with no human-scale reference reads as a toy. Every ship shot needs at least one:
- the ship's name and IMO number on the shell forward, as a decal
- a draught scale at the stem, numerals one metre apart
- a run of railing, a ladder, a hatch, or a figure
- foam that behaves at the right size

Decals are thin planes offset from the shell with polygonOffset and depthWrite off, or they z-fight
with the hull. Check them from the shot's own camera, not from a hero angle that hides the bow.

## Hero camera

A high hero angle makes a ship look like a model on a table. Put the camera 6-10 m above the water,
200-300 m out, on a 25-27 degree lens, and let the horizon sit on the ship's waterline. The hull then
sits in the sea instead of on it, and the swell gives the foreground something to do.

Too close is worse than too far: at 190 m on a 27 degree lens the bow runs off the left edge and the
frame becomes a wall of containers.

## Mirage

A superior mirage is a property of the air, not an effect layer. Do it by bending the frame: sample
the same sky, water and ship through a displaced coordinate, strongest at the horizon line, and let
the inverted copy come from the inversion itself.

What makes or breaks it is the shot, not the shader. At 300 m the horizon sits on the hull's waterline
and there is no room for a band, so the ship doubles over itself and reads as a double exposure. It
needs 1-1.3 km on a long lens (10-12 degrees), the ship small in frame, the true waterline on the
horizon, and a thin band. Then the hull loses contact with the sea and the inverted image sits above
it the way it does in the reference footage.

The inversion is mirrored about the subject's own top edge, computed from its bounding box, not about
the horizon. Mirroring about the horizon puts the inverted copy over the hull and reads as a double
exposure. Squash the copy (0.6-0.7) and haze it: a real inverted image is dimmer and softer than the
object. Give the two images a thin bright seam where they meet.

## Publishing

Archives sent to main must contain .git. A tree-only zip loses the commit identity and the push agent
has to recommit under its own name, which changes the SHA.

## Water at a grazing angle

The metre-scale waves are sub-pixel past a couple of hundred metres, so at a low camera the far water
turns to glass. Add centimetre chop: two short waves (1.1 m, 0.45 m) with the amplitude faded by camera
distance (exp(-d/190)), a patchy amplitude from low-frequency noise so it does not read as corduroy, and
a grazing boost on the detail gradient, because the same slope tilts the reflected ray much further when
you are looking along the surface.

Two traps: fade the chop hard with distance or it moires into rings on the mid-field, and never name a
GLSL variable `patch`. It is a reserved word in the shader language, the material silently fails to
compile, and the water simply disappears while everything else still renders.

## Encoding budget

The short has to fit in 16 MB. Detail costs bits: the v1 water encoded to 8.9 MB at crf 27, and the
same cut with real chop came to 18.5 MB at the same setting, over budget. crf 29 lands at 13.7 MB,
crf 30 at 11.9 MB. Measure the actual file every time; do not assume the last setting still fits.

## Where deck detail actually reads

Deck clutter is only worth building if the shot camera can see it. Two things kill it silently: the
bulwark hides anything under about 1.5 m from a camera near deck height, and the deck itself is edge-on
from a low insert, so it collapses to a dark line. Check every new deck object by rendering the insert
camera it is meant for, not just the model on its own. The station parameter is not obvious either: with
the bow at -Z, station t = 1 is the stern, so the big empty deck run in the insert is the stern deck,
not the foredeck.

## The sun is not a sticker

A hard smoothstep disc clipped to white reads as a graphic circle pasted on the sky. Give it an angular
radius in radians, a soft edge over the last few percent of the radius, limb darkening toward the rim,
and a halo built from several powers of the dot product so the glow has a tight core and a wide falloff.
The wide powers are what put light into the haze; the tight ones are what stop the disc looking cut out.

## Detail has a viewing distance

A 1 m bollard is about 7 pixels from 130 m and nothing at all from 300 m, which is where this cut's
cameras sit. Deck detail is only worth building at the scale of the shot that will see it: a deck crane
with a 13 m jib reads at 300 m, a lifeboat reads at 130 m, a ladder rung reads only in a close insert.
Place it where the camera looks, too. A probe object of known size at the intended station, rendered
through the intended camera, answers in one frame what guesswork does not.

## Never invent an identity, and label a recreation in frame

A hull name and an IMO number are real-world identifiers. Putting made-up ones on a rendered ship in a
video about a real incident is the kind of detail that gets a post called out, because a viewer cannot
tell it is invented. Render the class, not an identity: a generic marking and a draught scale give the
hull its scale without claiming to be a specific vessel.

Any recreation of a real event is labelled in the picture, not only in the description: on screen early,
on the same plate as any place and date, and on the end card next to the reporting credit. The label and
the factual line are never on screen apart, so the two cannot be read as one claim.

## Testing a shader frame

A single-frame render started mid-timeline is not the same frame as that number in a full pass: the
warm-up state is missing and the frame comes back wrong in ways that look like your edit. Either render
from frame 0, or judge the change in a full pass. A dedicated one-shot scene that holds the camera you
care about at t = 0 (scenes/mirtest) makes a shader change testable in four seconds. Two frame-0 renders
of the same scene differ by a mean of 0.07/255, which is noise, so frame-0 comparisons are trustworthy.

## Aerial haze starts at the middle distance, not at the ship
Water haze was `smoothstep(500, 4200)` at 0.92, which turned everything past half a kilometre into one pale grey band where the sea met the sky, and the widest shots went flat. It is now `smoothstep(900, 6000)` at 0.85: the near and middle water keep their own colour and chop, and the horizon still washes out. Check: render the shot-3 camera (mirtest frame 0) and confirm texture survives at roughly twice the subject's distance.

## The inverted band's top edge must not read as a ridge
The band height wanders on summed sines. Three low frequencies with a dominant 0.10 term gave rounded humps that read as a mountain ridge along the horizon. Five terms from 0.055 down to 0.024 at shorter wavelengths break the edge into small irregular teeth instead. Check: render the shot-6 camera (mirtest frame 120) and confirm no single hump is wider than about a container bay.

## The inverted layer is air, not a mirrored copy
A mirage's inverted image is seen through a column of hot air: it smears vertically, loses contrast with height and washes toward the sky it stands in. It is not a sharp mirrored copy with an alpha ramp, which reads as a dark ridge along the horizon. The composite now takes five vertical taps whose radius grows with height, washes the inverted sample toward the local sky colour more strongly the higher it goes, and drops its contrast with height. The wash is masked to the pixels where the inverted sample actually differs from the sky, so the sunset behind the band keeps its colour. Check: mirtest frame 120 (shot-6 camera) - the inverted ship should be a pale smeared ghost, and the sky above it should be unchanged in colour.
