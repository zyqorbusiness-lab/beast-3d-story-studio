---
name: movement
description: Move the camera. Use when authoring any shot's camera, choosing a move for a beat, or fixing a move that feels mechanical.
---
# Movement

The reference camera drifts: 3-9 px per frame at 360 px wide, which is a slow slide, not a move.
That calm is right and we keep it, but it never uses movement to mean anything. Here a move is
chosen by the beat.

## Rules (numbers in `docs/STANDARDS.md` section 3)

1. One move per shot. Never dolly and pan and roll at once.
2. Every move eases in and out. No linear start, no linear stop. Use
   `easeInOutCubic(t) = t<0.5 ? 4t^3 : 1-(-2t+2)^3/2`.
3. Speed: 0.4-1.2 units/s of travel, or 1.5-6 deg/s of orbit. A move that crosses more than a third
   of the frame in under a second is a whip, and a whip is allowed once per 15 s.
4. Push in for reveals: 4-12% scale change over the shot. More reads as a zoom, which is cheap.
5. Never cross the 180 degree line between adjacent shots: keep the subject on the same side of
   frame, or make the crossing the point of a cut.
6. No handheld shake. This is a rig.
7. Move length equals shot length. A move that stops halfway leaves the frame dead.

## Beat to move

| beat | move |
|---|---|
| cold open | static, or 2% push in |
| stakes | slow push in, 8% |
| mechanism | lateral track or a 20-40 deg orbit, one part per shot |
| complication | closer, tighter lens, small push in |
| turn | cut to the widest shot, then a slow pull back |
| payoff | static hold, no move |
| residue | static, drift under 0.3 units/s |

## Implementation

- Write each shot's camera as a function of progress: `(cam, p) => { ... }` with `p` already
  eased. Position on a path, then `camera.lookAt(target)` with the target itself easing.
- Orbit: `angle = a0 + (a1-a0)*p; cam.position.set(cx + r*sin(angle), y, cz + r*cos(angle))`.
- Track: interpolate start and end positions only, keep the look target fixed.
- Push: `cam.position.lerpVectors(near, far, p)` toward the subject, or scale fov by 1-0.12p.
- Never animate with `Math.sin(t)` for camera position unless the shot is deliberately looping;
  sine motion has no start or stop and reads as a screensaver.

## Check

Read the camera path as numbers before rendering: start and end position, total travel, total
rotation. If any shot's travel is above the speed limit or the rotation is combined with a
translation, it fails before a frame is rendered.
