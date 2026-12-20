#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
target=../dist/assets/story/yard/under-the-oak.mp4
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
python3 score.py "$tmp/score.wav"
node film.cjs | ffmpeg -v warning -y -f rawvideo -pix_fmt rgba -s 1280x720 -r 48 -i pipe:0 -i "$tmp/score.wav" \
  -vf "scale=out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset slow -threads 5 -crf 20 \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 144k \
  -metadata title='Little Leaf — Under the Oak' -movflags +faststart "$target"
