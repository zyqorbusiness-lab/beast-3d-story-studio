#!/usr/bin/env bash
# Finish the Ajman render. Always passes --keep: without it the renderer wipes the output directory
# on start, which threw away 619 finished frames once. Missing frames are found, not assumed.
set -uo pipefail
cd "$(dirname "$0")/.."
R="node engine/render.mjs --scene scenes/ajman2 --out out/ajman2 --root . --fps 24 --dur 30 --w 1080 --h 1920 --no-encode --keep"
for f in $(seq 0 719); do
  p=$(printf "out/ajman2/f_%05d.png" "$f")
  [ -f "$p" ] || echo "$f"
done > /tmp/missing.txt
echo "[finish] missing $(wc -l < /tmp/missing.txt) frames"
awk 'NR==1{s=$1;p=$1;next}{if($1==p+1){p=$1}else{print s, p+1; s=$1; p=$1}}END{if(NR>0)print s, p+1}' /tmp/missing.txt |
while read -r a b; do echo "[finish] range $a-$b"; $R --from "$a" --to "$b"; done
echo "[finish] encode"; bash tools/encode_ajman.sh
echo "[finish] done"
