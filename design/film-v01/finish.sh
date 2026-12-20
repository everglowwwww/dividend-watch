#!/bin/bash
set -eo pipefail
: "${FFMPEG:=ffmpeg}"
D="../../output/候选/宣传片-v01"
mkdir -p "$D"
base="$D/红利观察-20秒"
"$FFMPEG" -loglevel error -y -i build/film.mp4 -i build/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart -metadata title="红利观察 · 看懂红利估值，再决定。" "$base-高清.mp4"
"$FFMPEG" -loglevel error -y -i build/film.mp4 -i build/mix.wav -map 0:v:0 -map 1:a:0 -vf scale=1440:900:flags=lanczos -c:v libx264 -threads 8 -preset fast -crf 18 -g 120 -c:a aac -b:a 192k -ar 48000 -movflags +faststart -metadata title="红利观察 · 看懂红利估值，再决定。" "$base-预览.mp4"
"$FFMPEG" -loglevel error -y -ss 2.45 -i build/film.mp4 -frames:v 1 -pix_fmt yuvj444p -q:v 2 "$D/poster.jpg"
cp review.html "$D/index.html"
