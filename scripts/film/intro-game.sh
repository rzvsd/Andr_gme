#!/bin/sh
# The intro film as the game plays it (public/film/lights-out-intro.mp4), from a recording of the film and its sound:
#   node scripts/film/intro-record.cjs /tmp/film.mp4      (the dev server must run; about 15 minutes)
#   node scripts/film/intro-sound.cjs /tmp/film.wav
#   sh scripts/film/intro-game.sh /tmp/film.mp4 /tmp/film.wav [out.mp4]
# 1280 wide H.264 with AAC sound, about 3 MB for 47 seconds: every Android WebView and browser plays it, and it
# starts before it has loaded to the end. The game reads the file's own length and shape. Only the still pictures of
# REDUCE FLASHING follow the film's timing: FILM.stills in src/theme/storyTokens.js.
set -e
video="$1"
sound="$2"
out="${3:-public/film/lights-out-intro.mp4}"
[ -f "$video" ] && [ -f "$sound" ] || { echo "usage: sh scripts/film/intro-game.sh film.mp4 film.wav [out.mp4]"; exit 1; }
ffmpeg -y -loglevel error -i "$video" -i "$sound" -map 0:v -map 1:a \
  -vf "scale=1280:-2:flags=lanczos,setsar=1" -c:v libx264 -preset veryslow -profile:v high -level 4.0 -crf 28 -pix_fmt yuv420p \
  -filter:a "loudnorm=I=-16:TP=-1.5:LRA=14" -c:a aac -b:a 96k -ar 48000 -ac 2 -movflags +faststart -shortest "$out"
ls -l "$out"
