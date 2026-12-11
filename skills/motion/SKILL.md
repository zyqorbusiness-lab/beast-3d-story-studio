---
name: motion
description: Animate objects. Use when something moves in the frame and it feels weightless, linear, or mechanical.
---
# Motion

Camera movement is covered in `movement`. This is the movement of things: how a train decelerates,
how a flag settles, how a lid falls. The difference between an animation that reads as physics and
one that reads as keyframes is easing, overshoot and overlap.

## Rules (numbers in `docs/STANDARDS.md` section 7)

1. Arrivals use cubic or quintic ease-out. Departures use ease-in. Nothing moves linearly.
2. Every arrival overshoots by 3-8% and settles back. A lid that stops exactly at its angle looks
   like a value in a file.
3. Secondary motion: when a thing stops, one attached element keeps going 4-10 frames. A rope, a
   coat, a bucket, a plume.
4. Motion blur at 180 degree shutter: 0.5 frame of blur at 24 fps. Either accumulate subframes or
   render with a shutter-accurate blur pass; do not fake it with a directional smear.
5. Weight: heavy objects accelerate slower and settle harder. Nothing floats unless it is meant to.
6. Entrances come from outside frame or from behind an occluder. Nothing fades in from nothing.
7. Actions overlap by 2-4 frames. Everything starting on the same frame is the mark of a machine.

## Implementation

- `easeOutQuint(t) = 1-(1-t)^5`, `easeOutBack(t, s=1.2)` for arrivals with overshoot built in.
- Keep an animation clock per object, started at different frame offsets, so overlap is data rather
  than a coincidence.
- Secondary motion: drive the attached element with a damped spring toward the primary object's
  position, `v += (target-pos)*k - v*d`, with `k` around 0.25 and `d` around 0.12 per frame. Two
  lines, and it produces the settle for free.
- Motion blur: render 2-3 subframes per output frame with the scene advanced by a fraction of the
  frame time, and average them. Costs render time, buys the look.

## Check

Scrub the frame sequence for any object that starts or stops instantly. If a moving object's
velocity graph is a rectangle rather than a curve, it fails. Frame-by-frame inspection of the 12
frames around every stop is the test that catches it.
