#!/usr/bin/env bash
# Encode the Ajman short: frames from the renderer, caption plates overlaid, voice and bed mixed in.
# Every plate carries the recreation label, and the label is on screen from 0.6 s onward.
# Usage: encode_ajman.sh OUT.mp4 FRAMES_DIR CRF
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=${1:-out/ajman_short.mp4}
SRC=${2:-out/ajman2v6}
CRF=${3:-29}
ffmpeg -y -framerate 24 -i "$SRC/f_%05d.png" -i out/ajman2_audio.wav \
  -i out/cap0.png -i out/cap1.png -i out/cap2.png -i out/cap3.png -i out/cap4.png \
  -filter_complex "\
[0:v][2:v]overlay=0:0:enable='between(t,0.6,2.9)'[v0];\
[v0][3:v]overlay=0:0:enable='between(t,2.9,6.0)'[v1];\
[v1][4:v]overlay=0:0:enable='between(t,20.6,24.2)'[v2];\
[v2][5:v]overlay=0:0:enable='between(t,25.0,29.4)'[v3];\
[v3][6:v]overlay=0:0:enable='between(t,8.0,9.7)'[v4];\
[v4]format=yuv420p[vout]" \
  -map "[vout]" -map 1:a \
  -c:v libx264 -preset veryfast -crf "$CRF" -profile:v high -movflags +faststart \
  -c:a aac -b:a 128k -shortest "$OUT"
ls -lh "$OUT" | awk '{print $5, $9}'
