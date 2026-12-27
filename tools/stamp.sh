#!/bin/sh
# Run before publishing: checks that every app file is stored offline, then stamps sw.js with a
# version made from the files' contents, so installed copies know to update.
cd "$(dirname "$0")/.." || exit 1
for f in index.html manifest.webmanifest css/*.css js/*.js icons/*.png; do grep -q "'$f'" sw.js || { echo "sw.js is missing $f"; exit 1; }; done
v=$(cat index.html manifest.webmanifest css/*.css js/*.js icons/*.png | shasum | cut -c1-10)
sed -i '' "s/^const VERSION = .*/const VERSION = 'enharmonic-$v';/" sw.js && grep '^const VERSION' sw.js
