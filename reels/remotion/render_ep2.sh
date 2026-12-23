#!/bin/bash
# ЭЕШ reel: one bundle, then 16 short single-tab renders, 4 at a time (multi-tab swangle drops tiles), plus the audio; then join.
# Short parts keep all cores busy to the end, and a fix needs only its own parts again:
#   ./render_ep2.sh EeshEp4        whole reel
#   ./render_ep2.sh EeshEp4 3 12   parts 3 and 12 again (00-15, or a for the audio), then join
cd "$(dirname "$0")"
COMP=${1:-EeshEp2}; shift
B="--browser-executable=/usr/bin/google-chrome --chrome-mode=chrome-for-testing"
R="--gl=swangle --concurrency=1 $B --log=error"
D=out/$COMP; P=16; mkdir -p "$D"
npx remotion bundle src/Root.tsx --out-dir="$D/bundle" --log=error || exit 1
N=$(npx remotion compositions "$D/bundle" $B 2>/dev/null | awk -v C0="$COMP" '$1==C0{print $4}')
[ -n "$N" ] || { echo "no composition $COMP"; exit 1; }
Q=$(( (N + P - 1) / P ))
part() {
  local n=$1 a b
  if [ "$n" = a ]; then timeout 3000 npx remotion render "$D/bundle" "$COMP" "$D/audio.wav" --codec=wav $R
  else
    a=$((10#$n * Q)); b=$((a + Q - 1)); [ $b -ge $N ] && b=$((N - 1))
    timeout 3000 npx remotion render "$D/bundle" "$COMP" "$D/$n.mp4" --frames=$a-$b --muted --crf=14 $R
  fi > "$D/$n.log" 2>&1 && echo "part $n ok $(date +%T)" || echo "part $n FAILED, see $D/$n.log"
}
export -f part; export COMP D N Q R
ALL=($(seq -w 0 $((P - 1)))); JOBS=(a "${ALL[@]}"); [ $# -gt 0 ] && JOBS=("$@")
echo "frames $N, $Q a part, start $(date +%T)"
printf '%s\n' "${JOBS[@]}" | xargs -P 4 -I{} bash -c 'part {}'
printf "file '%s.mp4'\n" "${ALL[@]}" > "$D/list.txt"
ffmpeg -loglevel error -y -f concat -safe 0 -i "$D/list.txt" -i "$D/audio.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest "out/$COMP.mp4" && echo "done $(date +%T)"
