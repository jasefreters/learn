#!/bin/sh
# Run after changing any js/ or css/ file, so browsers fetch the new copy instead of a cached one.
V=$(date +%Y%m%d%H%M%S)
for f in *.html; do sed -i -E "s#(src|href)=\"(js/[a-z0-9-]+\.js|css/styles\.css)(\?v=[0-9]+)?\"#\1=\"\2?v=$V\"#g" "$f"; done
echo "Version set to $V"
