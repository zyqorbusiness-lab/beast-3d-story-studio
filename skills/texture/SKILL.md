---
name: texture
description: Build surfaces. Use when choosing materials, adding micro-detail, or fixing a render that looks like plastic or like a flat-shaded toy.
---
# Texture

The reference reads as handmade because every surface has a material decision behind it: rough
wood, matte cloth, a specular rim on metal. The difference between "low-poly toy" and "hand-built
diorama" is almost entirely roughness spread and micro-detail.

## Rules (numbers in `docs/STANDARDS.md` section 6)

1. Two to four distinct materials per shot, no more. A shot with eight materials has no material.
2. Roughness spread inside every shot: at least one surface under 0.35 and one over 0.75. This is
   what creates the specular hit that reads as light in the frame.
3. Every large flat surface carries micro-detail: grain, noise, or a normal map. A 6 x 6 unit
   ground plane with a single colour is the fastest way to look cheap.
4. At least one visible specular hit from the key per shot.
5. Flat shading is for stylised foliage and terrain only, never for anything the camera holds on.
6. Grain 1.5-2.5% in the final pass. Over 3% it stops being film and becomes noise.
7. Feature scale consistency: a texture's features stay within 2x of the subject's own features, or
   the object reads as a different size than it is.

## Material recipes

| surface | three.js | numbers |
|---|---|---|
| painted wood | MeshStandardMaterial | roughness 0.65-0.8, metalness 0, colour from the palette, normal map from procedural noise |
| bare metal | MeshStandardMaterial | roughness 0.25-0.4, metalness 0.85-0.95, envMapIntensity 1.0 |
| cloth, uniform | MeshStandardMaterial | roughness 0.85-0.95, sheen via MeshPhysicalMaterial 0.3-0.5 |
| skin, stylised head | MeshPhysicalMaterial | roughness 0.4-0.5, clearcoat 0.3-0.4, clearcoatRoughness 0.5 |
| glass | MeshPhysicalMaterial | transmission 1, roughness 0.05-0.15, ior 1.5 |
| water | MeshStandardMaterial | roughness 0.1-0.2, metalness 0.0, colour deep, plus a normal map animated on time |
| ground, grass | MeshStandardMaterial | roughness 0.95-1.0, vertex colour variation, flatShading true |

## Implementation

- Micro-detail without assets: generate a noise texture once in code (`DataTexture` from a small
  procedural noise function) and reuse it as a roughness map with a low strength. Free, and it
  kills the plastic look.
- Break up flat colour with vertex colours driven by a noise function, not with a texture. It costs
  nothing and reads as handmade variation.
- Environment light: `RoomEnvironment` through `PMREMGenerator` gives a free IBL that makes metal
  and glass behave. Without it, metal is a dark grey blob.

## Check

For each shot list the materials and their roughness values. If the spread rule is not met, change
a material before changing the light: material spread is what makes the light visible.
