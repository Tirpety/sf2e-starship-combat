#!/bin/sh
# Render every SVG in $1 to a transparent 512px PNG in $2 with headless Chrome.
set -e
IN="$1"; OUT="$2"; mkdir -p "$OUT"
for f in "$IN"/*.svg; do
  n=$(basename "$f" .svg)
  google-chrome --headless=new --no-sandbox --hide-scrollbars --default-background-color=00000000 \
    --window-size=512,512 --screenshot="$OUT/$n.png" "file://$f" >/dev/null 2>&1
done
