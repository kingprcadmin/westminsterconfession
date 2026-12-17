#!/bin/sh
# Bump the site version before each push so browsers fetch fresh files.
# Usage: tools/bump-version.sh   (run from the repo root)
set -e
cd "$(dirname "$0")/../docs"
old=$(sed -n 's/.*var DATA_VERSION = "\([0-9]*\)".*/\1/p' js/app.js)
new=$((old + 1))
sed -i '' -e "s/var DATA_VERSION = \"$old\"/var DATA_VERSION = \"$new\"/" js/app.js
sed -i '' -e "s/?v=$old\"/?v=$new\"/g" -e "s/var V = \"$old\"/var V = \"$new\"/" index.html
printf '{"v":"%s"}\n' "$new" > version.json
echo "version $old -> $new"
