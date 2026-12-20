#!/bin/sh
set -eu
cd "$(dirname "$0")"
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --python-exit-code 1 --python medal.py -- "${1:-2200}" "${2:-32}"
