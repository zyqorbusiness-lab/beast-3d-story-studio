#!/usr/bin/env bash
# Render a pass into a frames directory, scene as the optional second argument. Renders only missing or
# truncated frames, always --keep. Encoding is a separate step so frames can be inspected first.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${1:-out/ajman2v3}
SCENE=${2:-scenes/ajman2}
mkdir -p "$D"
for f in $(seq 0 719); do
  p=$(printf "$D/f_%05d.png" "$f")
  # a frame counts as present only if it is a whole file: a killed run can leave a truncated
  # PNG behind, and existence alone would keep it forever
  if [ ! -f "$p" ] || [ "$(stat -c%s "$p")" -lt 500000 ]; then echo "$f"; fi
done > /tmp/missing_v3.txt
echo "[v3] missing $(wc -l < /tmp/missing_v3.txt) frames at $(date +%H:%M:%S)"
awk 'NR==1{s=$1;p=$1;next}{if($1==p+1){p=$1}else{print s, p+1; s=$1; p=$1}}END{if(NR>0)print s, p+1}' /tmp/missing_v3.txt |
while read -r a b; do
  echo "[v3] range $a-$b at $(date +%H:%M:%S)"
  node engine/render.mjs --scene "$SCENE" --out "$D" --root . --fps 24 --dur 30 --w 1080 --h 1920 --no-encode --keep --from "$a" --to "$b"
done
echo "[v3] done at $(date +%H:%M:%S)"
