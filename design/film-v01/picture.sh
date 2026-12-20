#!/bin/bash
set -eo pipefail
: "${FFMPEG:=ffmpeg}"
./build/draw 1920 8 | "$FFMPEG" -v error -y -f rawvideo -framerate 60 -video_size 1920x1200 -pixel_format rgba -i - -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p" -c:v libx264 -crf 15 -preset fast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -g 120 -threads 8 build/film.mp4
