#!/bin/bash
set -eo pipefail
list=${1:-'0,30,60,109,170,210,231,250,278,309,350,393,436,465,515,557,580,635,696,715,751,797,825,872,936,978,1000,1030,1070,1195'}
w=${2:-576}
cols=${3:-3}
n=$(echo "$list" | awk -F, '{print NF}')
./build/draw "$w" 2 "$list" | "$FFMPEG" -loglevel error -y -f rawvideo -pixel_format rgba -video_size "${w}x$((w*5/8))" -i - -vf "tile=${cols}x$(((n+cols-1)/cols))" -frames:v 1 -pix_fmt yuvj444p -q:v 2 build/sheet.jpg
