#!/bin/sh
# Makes the films of all chapters again: sh scripts/film/codex/run.sh, from the project folder. Needs python3 (opencv, numpy, pillow), ffmpeg,
# Montserrat (variable) as /tmp/w/mont.ttf and codex's nine films as /tmp/c1.mp4 to /tmp/c9.mp4 (branch codex_videos).
# The films come out in /tmp/w: chapter-1..9.mp4, v10.mp4 and v11.mp4 with their sound s10.wav and s11.wav.
set -e
here="$PWD/scripts/film/codex"
export ART="$PWD/docs/lights-out/art/"
mkdir -p /tmp/w/fr /tmp/w/cut /tmp/w/pl /tmp/w/seg
cp "$here"/*.py /tmp/w/
cd /tmp/w
python3 -c "import cv2,glob,os; [cv2.imwrite('fr/'+os.path.basename(f)[:-5]+'.png',cv2.imread(f)) for f in glob.glob('$here/fr/*.webp')]"
for s in cells hush hushd plates balc cast dawn; do python3 $s.py; done # the heroes cut out, the empty places
python3 e36.py # chapter 3 (its chapter 6 is made again below)
for c in 1 2 4 6 7 8 9; do python3 build.py $c; done
python3 f10.py make
python3 f11.py make
python3 sound.py 10 s10.wav
python3 sound.py 11 s11.wav
for c in 10 11; do ffmpeg -v error -y -i v$c.mp4 -i s$c.wav -c:v libx264 -profile:v high -pix_fmt yuv420p -preset slow -crf 23 -g 48 -c:a aac -b:a 144k -ar 44100 -movflags +faststart chapter-$c.mp4; done
