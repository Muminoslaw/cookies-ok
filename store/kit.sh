#!/bin/sh
# Builds the store package and one kit per store into dist/. Run after "npm run build" and store/images.cjs.
set -e
cd "$(dirname "$0")/.."
version=$(node -p "require('./static/manifest.json').version")
package=cookies-ok-store-$version.zip
rm -rf dist/kits "dist/$package"
# The stores want manifest.json at the top. "_metadata" is written by a browser that loaded the folder and is not part of the extension.
(cd dist/cookies-ok && zip -qrX "../$package" . -x '_metadata/*')
for store in edge chrome; do
  kit=Cookies-OK-$store-kit-$version
  mkdir -p "dist/kits/$kit"
  cp -r store/images store/fields.md store/privacy-policy.html "dist/$package" "dist/kits/$kit/"
  sed '/^W Firefoksie zamie/d;/^## Tylko Firefox/,$d' store/descriptions.md > "dist/kits/$kit/descriptions.md"
  sed -e '/@BEFORE@/{r store/before.md' -e 'd}' -e "s/@VERSION@/$version/g" "store/$store.md" > "dist/kits/$kit/KROKI-$store.md"
  (cd dist/kits && zip -qrX "$kit.zip" "$kit")
done
