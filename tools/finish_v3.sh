#!/usr/bin/env bash
# Render the v3 pass (water chop + mirage contrast) into out/ajman2v3. Renders only missing frames,
# always --keep. Encoding is a separate step so frames can be inspected first.
set -uo pipefail
cd "$(dirname "$0")/.."
D=${1:-out/ajman2v3}
mkdir -p "$D"
for f in $(seq 0 719); do
  p=$(printf "$D/f_%05d.png" "$f")
  [ -f "$p" ] || echo "$f"
done > /tmp/missing_v3.txt
echo "[v3] missing $(wc -l < /tmp/missing_v3.txt) frames at $(date +%H:%M:%S)"
awk 'NR==1{s=$1;p=$1;next}{if($1==p+1){p=$1}else{print s, p+1; s=$1; p=$1}}END{if(NR>0)print s, p+1}' /tmp/missing_v3.txt |
while read -r a b; do
  echo "[v3] range $a-$b at $(date +%H:%M:%S)"
  node engine/render.mjs --scene scenes/ajman2 --out "$D" --root . --fps 24 --dur 30 --w 1080 --h 1920 --no-encode --keep --from "$a" --to "$b"
done
echo "[v3] done at $(date +%H:%M:%S)"
