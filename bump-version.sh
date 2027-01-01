#!/bin/sh
# Run after changing any js/ or css/ file, so browsers fetch the new copy instead of a cached one.
# It also tells sw.js (the offline copy) the new version and every file to keep on the device.
V=$(date +%Y%m%d%H%M%S)
for f in *.html; do sed -i -E "s#(src|href)=\"(js/[a-z0-9-]+\.js|css/styles\.css)(\?v=[0-9]+)?\"#\1=\"\2?v=$V\"#g" "$f"; done
FILES=$( { ls *.html; echo manifest.webmanifest; ls js/*.js css/*.css | sed "s/\$/?v=$V/"; find img -type f | sort; } | sed 's/.*/"&"/' | paste -sd, -)
sed -i -E "s#^const VERSION = .*#const VERSION = '$V';#; s#^const FILES = .*#const FILES = [$FILES];#" sw.js
echo "Version set to $V"
