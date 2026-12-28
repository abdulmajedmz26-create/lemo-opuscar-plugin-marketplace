#!/bin/sh
# Narration by Microsoft Edge TTS (online): writes vo/v1..v5.mp3. Skips takes that exist.
set -e
cd "$(dirname "$0")"; mkdir -p vo; EDGE=${LIB:-$HOME/lemo-opuscar}/.venv/bin/edge-tts
say() { [ -s "vo/$1.mp3" ] || "$EDGE" ${HTTPS_PROXY:+--proxy "$HTTPS_PROXY"} --voice ar-SA-HamedNeural --rate="$3" --text "$2" --write-media "vo/$1.mp3"; }
say v1 "قطرةٌ واحدة، لا يكادُ يراها أحد." -8%
say v2 "لكنَّ صنبورًا يقطُرُ كلَّ ثانية، يُهدِرُ في السنة أكثرَ من أحدَ عشرَ ألفَ لتر." -4%
say v3 "وتحتَ أقدامِنا، مخزونٌ يتجدَّدُ ببطء." -8%
say v4 "أغلِقِ الصُّنبور." -8%
say v5 "فالقطرةُ التي تحفظُها اليوم، حياةٌ لغدٍ." -8%
