#!/usr/bin/env bash
# Encode the Ajman short: frames from the renderer, captions overlaid, voice and bed mixed in.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=${1:-out/ajman_short.mp4}
SRC=${2:-out/ajman2}   # frames directory; v3 pass lives in out/ajman2v3
CRF=${3:-27}
ffmpeg -y -framerate 24 -i $SRC/f_%05d.png -i out/ajman2_audio.wav \
  -i out/cap1.png -i out/cap2.png -i out/cap3.png \
  -filter_complex "\
[0:v][2:v]overlay=0:0:enable='between(t,2.9,6.0)'[v1];\
[v1][3:v]overlay=0:0:enable='between(t,20.6,24.2)'[v2];\
[v2][4:v]overlay=0:0:enable='between(t,25.0,29.4)'[v3];\
[v3]format=yuv420p[vout]" \
  -map "[vout]" -map 1:a \
  -c:v libx264 -preset veryfast -crf $CRF -profile:v high -movflags +faststart \
  -c:a aac -b:a 128k -shortest "$OUT"
ls -lh "$OUT" | awk '{print $5, $9}'
