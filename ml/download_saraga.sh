#!/usr/bin/env bash
# Resumable Saraga download. mirdata's own downloader restarts from zero on any
# network drop (13.4GB, no HTTP range support) — this fetches the same Zenodo
# file with curl -C - so a dropped connection just continues, then hands the
# verified zip back to mirdata for extraction + validation.
set -euo pipefail

DIR="$HOME/mir_datasets/saraga_carnatic"
ZIP="$DIR/saraga1.5_carnatic.zip"
URL="https://zenodo.org/record/4301737/files/saraga1.5_carnatic.zip?download=1"
MD5_EXPECTED="e4fcd380b4f6d025964cd16aee00273d"

mkdir -p "$DIR"

until curl -L -C - --retry 50 --retry-delay 10 --retry-all-errors \
      --speed-limit 10000 --speed-time 120 -o "$ZIP" "$URL"; do
  echo "[$(date +%T)] curl dropped, resuming from $(du -h "$ZIP" | cut -f1)..."
  sleep 15
done

echo "[$(date +%T)] download complete, verifying md5..."
MD5_ACTUAL=$(md5 -q "$ZIP")
if [[ "$MD5_ACTUAL" != "$MD5_EXPECTED" ]]; then
  echo "MD5 mismatch: $MD5_ACTUAL != $MD5_EXPECTED — zip corrupt, delete and rerun" >&2
  exit 1
fi

echo "[$(date +%T)] md5 ok, extracting via mirdata..."
cd "$(dirname "$0")"
source venv/bin/activate
python -c "
import mirdata
d = mirdata.initialize('saraga_carnatic')
d.download()
d.validate()
"
echo "[$(date +%T)] done."
