#!/bin/sh
# One command: narration, picture, sound, subtitles, final film. Needs the Lemo-Opuscar library (LIB) and ffmpeg 7+.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
sh "$HERE/voice.sh"
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 60 --out "$HERE/out/video.mp4"
.venv/bin/python "$HERE/mix.py"
.venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/subtitles_ar.srt"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/save-water.mp4" 60 1
