#!/bin/sh
# Run before each push: bumps the site version (so browsers and the offline copy refresh)
# and regenerates the per-page files, sitemap and 404 page.
set -e
cd "$(dirname "$0")/../docs"
old=$(sed -n 's/.*var DATA_VERSION = "\([0-9]*\)".*/\1/p' js/app.js)
new=$((old + 1))
sed -i '' -e "s/var DATA_VERSION = \"$old\"/var DATA_VERSION = \"$new\"/" js/app.js
sed -i '' -e "s/?v=$old\"/?v=$new\"/g" -e "s/var V = \"$old\"/var V = \"$new\"/" index.html
sed -i '' -e "s/var V = \"$old\"/var V = \"$new\"/" sw.js
printf '{"v":"%s"}\n' "$new" > version.json
python3 ../tools/build_pages.py
echo "version $old -> $new"
