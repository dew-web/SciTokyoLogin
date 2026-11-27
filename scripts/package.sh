#!/bin/sh
# extension/ をそのまま Chrome ウェブストア提出用の zip にまとめる (ビルド不要)。
set -eu
cd "$(dirname "$0")/.."
version=$(python3 -c 'import json; print(json.load(open("extension/manifest.json"))["version"])')
mkdir -p dist
out="dist/SciTokyoLogin-v${version}.zip"
rm -f "$out"
(cd extension && zip -q -r -X "../$out" . -x '.*' -x '*/.*')
echo "$out"
