#!/bin/bash
# Send one PNG plus a prompt to Gemini (gemini-2.5-flash-image) and save the returned image.
#   tools/gemini-image.sh dark  <slug>                  -> images/dark/<slug>.raw.png (then flatten)
#   tools/gemini-image.sh edit  <in.png> <out.png> "<prompt>"
# The key comes only from the GEMINI_API_KEY environment variable; it is sent as a header
# and never written to disk or printed. Request/response files go to a temp dir that is
# deleted on exit.
set -euo pipefail
: "${GEMINI_API_KEY:?export GEMINI_API_KEY first (Google Cloud project gen-lang-client-0995287861)}"
cd "$(dirname "$0")/.."

DARK_PROMPT="Redraw the attached ink-and-wash illustration for a dark-mode website. Keep the composition, subject, position, scale and every line exactly the same; do not add, remove or rearrange anything. Change only the colours: the paper becomes a flat, uniform, very dark warm charcoal (#191714), with no texture, no vignette, no border and no frame. The ink lines become a soft warm off-white (#ece6da) instead of black, same thin uniform strokes. Keep the loose translucent watercolour washes in the same natural hues as the original, a little brighter and more luminous so they glow softly on the dark paper; pale objects stay pale and light. No text. Plenty of empty dark space around the small centered subject. Critical: the output must be the same size as the input (1056x992) with the subject at exactly the same size and position as in the input; do not zoom in or crop. The background must be almost black, close to #191714, darker than charcoal grey."

case "${1:-}" in
  dark) in="images/$2.png"; out="images/dark/$2.raw.png"; prompt="$DARK_PROMPT ${3:-}" ;;
  edit) in="$2"; out="$3"; prompt="$4" ;;
  *) sed -n 2,4p "$0"; exit 1 ;;
esac
[ -f "$in" ] || { echo "no such file: $in" >&2; exit 1; }

tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
python3 -I - "$in" "$prompt" > "$tmp/req.json" <<'PY'
import json, sys, base64
img = base64.b64encode(open(sys.argv[1], "rb").read()).decode()
print(json.dumps({"contents": [{"parts": [{"text": sys.argv[2]}, {"inline_data": {"mime_type": "image/png", "data": img}}]}],
                  "generationConfig": {"responseModalities": ["IMAGE"]}}))
PY
curl -sS -X POST "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent" \
  -H "x-goog-api-key: $GEMINI_API_KEY" -H "Content-Type: application/json" \
  --data-binary @"$tmp/req.json" > "$tmp/resp.json"
python3 -I - "$tmp/resp.json" "$out" <<'PY'
import json, sys, base64
r = json.load(open(sys.argv[1]))
for c in r.get("candidates", []):
    for p in c.get("content", {}).get("parts", []):
        d = p.get("inline_data") or p.get("inlineData")
        if d:
            open(sys.argv[2], "wb").write(base64.b64decode(d["data"]))
            print("saved", sys.argv[2]); sys.exit(0)
# No image (e.g. finishReason NO_IMAGE, or an API error): show the reason, not the request.
print("no image returned:", json.dumps(r.get("error") or r.get("candidates") or r)[:400], file=sys.stderr); sys.exit(1)
PY
