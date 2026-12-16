#!/bin/bash
# ЭЕШ reel: 4 separate single-tab renders (multi-tab swangle drops tiles), then concat + audio.
cd "$(dirname "$0")"
COMP=${1:-EeshEp2}
R="--gl=swangle --concurrency=1 --browser-executable=/usr/bin/google-chrome --chrome-mode=chrome-for-testing --log=error"
N=$(npx remotion compositions src/Root.tsx --browser-executable=/usr/bin/google-chrome --chrome-mode=chrome-for-testing 2>/dev/null | awk -v C0="$COMP" '$1==C0{print $4}')
Q=$(( (N + 3) / 4 )); C=()
for i in 0 1 2 3; do a=$((i*Q)); b=$(( (i+1)*Q-1 )); [ $b -ge $N ] && b=$((N-1)); C+=("$a-$b"); done
echo "frames $N chunks ${C[*]}"
for r in "${C[@]}"; do
  timeout 7000 npx remotion render src/Root.tsx $COMP out/e_$r.mp4 --frames=$r --muted --crf=14 $R > out/e_$r.log 2>&1 &
done
wait
timeout 600 npx remotion render src/Root.tsx $COMP out/e_audio.wav --codec=wav $R > /dev/null 2>&1
printf "file 'e_%s.mp4'\n" "${C[@]}" > out/elist.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i out/elist.txt -i out/e_audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest out/$COMP.mp4
echo done
