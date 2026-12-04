#!/usr/bin/env bash
# Vertical reel of a finished permanent (under-eave RGB) lighting job,
# cut from the installer's phone clips. 464x848 portrait, 30 fps, no audio.
# Usage: scripts/build_permanent_reel.sh <dir-with-source-clips>
# Output: assets/video/permanent-reel.{mp4,webm} + permanent-reel-poster.jpg
set -euo pipefail
SRC="${1:?source dir}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/assets/video"; TMP="$(mktemp -d -t permreel.XXXX)"
EDIT="$SRC/copy_D08AAE4F-9544-4B43-BB6D-F4A4ADA44074.mov"
W=464; H=848; XF=0.5
cut () { # src start dur out
  ffmpeg -y -loglevel error -ss "$2" -t "$3" -i "$1" \
    -vf "scale=$W:$H:force_original_aspect_ratio=increase,crop=$W:$H,fps=30,format=yuv420p,setsar=1" \
    -an -c:v libx264 -crf 16 -preset fast "$4"
}
cut "$EDIT"               0.0  3.0 "$TMP/0.mp4"   # the house by day, before
# the house number slides across the garage header from ~1.2 s: blur a box that tracks it
BX="clip(456-151*(t-1.25)-45,0,$W-90)"
ffmpeg -y -loglevel error -i "$TMP/0.mp4" -filter_complex \
  "[0:v]split[a][b];[b]crop=90:34:'$BX':372,boxblur=luma_radius=10:luma_power=2:chroma_radius=8:chroma_power=2[bl];[a][bl]overlay=x='$BX':y=372:enable='gte(t,1.0)',format=yuv420p" \
  -an -c:v libx264 -crf 16 -preset fast "$TMP/1.mp4"
cut "$EDIT"               9.0  2.6 "$TMP/2.mp4"   # the Wi-Fi under-eave kits on site
cut "$EDIT"              11.2  3.0 "$TMP/3.mp4"   # first power-on at dusk
cut "$SRC/IMG_0369.MOV"   0.0  9.5 "$TMP/4.mp4"   # colour presets from the app
cut "$SRC/IMG_0371.MOV"   4.0  6.0 "$TMP/5.mp4"   # closer angle, colours
cut "$EDIT"              25.2  6.5 "$TMP/6.mp4"   # December preset
# chain crossfades
durs=(3.0 2.6 3.0 9.5 6.0 6.5)
inputs=""; for i in 1 2 3 4 5 6; do inputs="$inputs -i $TMP/$i.mp4"; done
fc=""; prev="0:v"; off=0
for i in 1 2 3 4 5; do
  off=$(awk -v o=$off -v d=${durs[$((i-1))]} -v x=$XF 'BEGIN{print o+d-x}')
  fc="$fc[$prev][$i:v]xfade=transition=fade:duration=$XF:offset=$off[v$i];"; prev="v$i"
done
fc="$fc[$prev]fade=t=in:st=0:d=0.4,format=yuv420p[out]"
ffmpeg -y -loglevel error $inputs -filter_complex "$fc" -map "[out]" -an \
  -c:v libx264 -crf 23 -preset slow -profile:v high -movflags +faststart "$OUT/permanent-reel.mp4"
ffmpeg -y -loglevel error -i "$OUT/permanent-reel.mp4" -an -c:v libvpx-vp9 -crf 34 -b:v 0 -row-mt 1 "$OUT/permanent-reel.webm"
ffmpeg -y -loglevel error -ss 16 -i "$OUT/permanent-reel.mp4" -frames:v 1 -q:v 3 "$OUT/permanent-reel-poster.jpg"
rm -rf "$TMP"; ls -la "$OUT"/permanent-reel*
