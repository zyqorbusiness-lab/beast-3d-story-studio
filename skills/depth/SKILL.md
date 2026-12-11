---
name: depth
description: Build the frame in z-space. Use when laying out any shot, when a render looks flat or toy-like, or when choosing focus, fog and occluders.
---
# Depth

The reference's tell is flatness: subject and background equally sharp, one plane of action, a
diorama seen from outside. Depth is the cheapest axis to beat it on.

## Rules (numbers in `docs/STANDARDS.md` section 1)

1. Three z-layers minimum: foreground occluder, subject plane, background. A shot with two layers
   is a diagram, not a shot.
2. One blurred foreground element in every third shot. It crosses the frame edge, is closer than
   0.6 x the subject distance, and is out of focus by at least 6 px at 1080 wide.
3. Camera at 4.0-7.0 units from the subject, 34-40 degree vertical field of view. Wider than 40
   and the subject distorts; narrower and the frame flattens into a poster.
4. Focus on the subject, aperture 0.0002-0.0005 in the bokeh pass, so the background sits 1.5-4 px
   of blur at 1080. Not more: this style wants a readable background, not a bokeh wallpaper.
5. Horizon between 0.28-0.45 or 0.55-0.72 of frame height. Never dead centre, never at the edge.
6. Anything past 20 units gets fog or graded haze. Atmospheric perspective is what sells scale.

## Implementation

- `camera.fov = 36`, `camera.near = 0.1`, `camera.far = 300`.
- `BokehPass(scene, camera, {focus: subjectDistance, aperture: 0.00035, maxblur: 0.012})` and
  update `focus` per shot when the subject distance changes.
- Fog colour must match the sky's horizon colour, not a neutral grey, or the join shows:
  `scene.fog = new THREE.Fog(horizonColor, 24, 78)` with `horizonColor` in linear space.
- Foreground occluders: a rock, a beam, a barrel, a shoulder. Give them `castShadow = false` (they
  are out of focus) and let the bokeh pass do the work.
- Parallax is what proves the layers are real. Any camera move must produce at least 4 px of
  relative shift between subject and background across the shot at 360 px wide.

## Check

Sample the first, middle and last frame of each shot. For each: can you name the three layers?
Is the background softer than the subject? Does the horizon sit off-centre? If any answer is no,
the shot is not done.
