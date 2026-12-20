#!/bin/bash
set -eo pipefail
: "${FFMPEG:=ffmpeg}"
for video in build/deliver/{02*,03*}/*.{mp4,gif}; do
 [ -f "$video" ] || continue
 echo "$video"
 "$FFMPEG" -hide_banner -nostats -i "$video" -map 0:v -map '0:a?' -progress pipe:1 -f null - 2>&1| grep -E 'Duration:|Stream #0:[01].*(: h264|: aac|: gif)|^frame=|^out_time=|^progress=end'|tail -9
done
