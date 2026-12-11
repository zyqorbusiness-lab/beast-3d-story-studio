# Start here

Read in this order. Nothing below assumes you have read the rest.

1. `docs/STANDARDS.md` - the numbers every render is checked against, on all seven axes.
2. `skills/story/SKILL.md` - how a fact becomes seven beats and a shot list. Do this before any
   modelling. A reel built from a shot list is a different object from a reel built shot by shot.
3. `skills/depth/`, `structure/`, `movement/`, `sound/`, `colour/`, `texture/`, `motion/` - one
   file per axis, each with the rules for that axis and the check for it.
4. `studies/segmentzerostories/POSTS.md` - what the reference actually does, measured. Read the
   aggregate first, then open the two or three reels closest to what you are building.
5. `engine/render.mjs` - how a scene becomes a file.
6. `scenes/` - the working examples.

## The order of work for a new short

1. Pick the fact. State it in one sentence with a turn in it. Record the source.
2. Write the seven beats. Run the story audit. Do not skip it.
3. Write the shot list table with every column filled, including `why`.
4. Build the scene, one shot at a time, against `docs/STANDARDS.md`.
5. Render, then measure the output with `tools/verify.py`. Fix what fails.
6. Inspect a contact sheet of the finished file by eye before calling it done.

A check that did not run is reported as NOT RUN. A render that fails a rule is reported with the
rule it failed. Neither is ever quietly dropped.
