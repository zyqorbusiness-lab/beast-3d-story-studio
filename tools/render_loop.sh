#!/bin/bash
# render_loop.sh <scene> <outdir> <fps> <dur> <w> <h> <n_frames> [budget_s]
SCENE=$1; OUT=$2; FPS=$3; DUR=$4; W=$5; H=$6; N=${7:-26}; BUDGET=${8:-100}
mkdir -p "$OUT"; ST="$OUT/.state"; FROM=$(cat "$ST" 2>/dev/null || echo 0)
TOTAL=$(python3 -c "print(int($FPS*$DUR))")
if [ "$FROM" -ge "$TOTAL" ]; then echo "DONE $FROM/$TOTAL"; exit 0; fi
TO=$((FROM+N)); [ "$TO" -gt "$TOTAL" ] && TO=$TOTAL
S=$(date +%s)
node engine/render.mjs --scene "$SCENE" --out "$OUT" --fps "$FPS" --dur "$DUR" --w "$W" --h "$H" --from "$FROM" --to "$TO" --keep --no-encode 2>&1 | tail -1
echo "$TO" > "$ST"
echo "progress $TO/$TOTAL frames, chunk took $(( $(date +%s) - S ))s"
