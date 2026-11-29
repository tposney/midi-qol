#!/bin/sh
# Copies the build to stage/, which a test server's modules/midi-qol links to while testing midi-next.
set -e
cd "$(dirname "$0")/.."
mkdir -p stage
rsync -a --delete dist/ stage/
echo "stage/ updated"
