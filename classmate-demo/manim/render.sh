#!/usr/bin/env bash
# 渲染全部 Manim 片段，并把视频与封面复制到 public/media/manim/
# 用法：bash manim/render.sh          （默认 720p30）
#       QUALITY=-ql bash manim/render.sh（快速 480p15，用于本地调试）
set -euo pipefail

cd "$(dirname "$0")/.."

MANIM_BIN="${MANIM_BIN:-manim}"
QUALITY="${QUALITY:--qm}"          # -ql 480p15 / -qm 720p30 / -qh 1080p60
OUT_DIR="public/media/manim"

case "$QUALITY" in
  -ql) RES="480p15" ;;
  -qm) RES="720p30" ;;
  -qh) RES="1080p60" ;;
  *)   RES="720p30" ;;
esac

mkdir -p "$OUT_DIR"

render() {
  local file="$1" scene="$2" out="$3" poster_at="$4"
  echo "==> 渲染 $scene"
  "$MANIM_BIN" "$QUALITY" --disable_caching "manim/scenes/${file}.py" "$scene"
  cp -f "media/videos/${file}/${RES}/${scene}.mp4" "${OUT_DIR}/${out}.mp4"
  if command -v ffmpeg >/dev/null 2>&1; then
    ffmpeg -y -loglevel error -ss "$poster_at" -i "${OUT_DIR}/${out}.mp4" -frames:v 1 -q:v 3 "${OUT_DIR}/${out}.jpg"
  fi
  echo "    已输出 ${OUT_DIR}/${out}.mp4"
}

render linear_function   LinearFunctionScene    linear-function   2
render quadratic_function QuadraticFunctionScene quadratic-function 3
render pythagoras        PythagorasScene        pythagoras        3
render solid_geometry    SolidGeometryScene     solid-geometry    4

echo "全部片段渲染完成，产物位于 ${OUT_DIR}/"
