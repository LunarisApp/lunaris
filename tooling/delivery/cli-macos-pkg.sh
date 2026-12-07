#!/usr/bin/env bash
set -euo pipefail

version=${PRODUCT_VERSION:?PRODUCT_VERSION is required}
identity=${APPLE_INSTALLER_SIGNING_IDENTITY:?Apple Installer signing identity is required}
archive="dist/lunaris-cli-$version"
asset="lunaris-cli-$version-universal-apple-darwin.pkg"
root="$(mktemp -d)"
trap 'rm -rf "$root"' EXIT
mkdir -p "$root/usr/local/bin" "$root/usr/local/share/doc/lunaris-cli"
install -m 755 "$archive/lunaris" "$root/usr/local/bin/lunaris"
install -m 644 "$archive/LICENSE" "$archive/THIRD-PARTY-LICENSES.txt" \
  "$root/usr/local/share/doc/lunaris-cli"
pkgbuild --root "$root" --install-location / --identifier app.lunaris.cli \
  --version "$version" --sign "$identity" "dist/$asset"
xcrun notarytool submit "dist/$asset" \
  --key "$RUNNER_TEMP/AuthKey_${APPLE_API_KEY}.p8" \
  --key-id "$APPLE_API_KEY" --issuer "$APPLE_API_ISSUER" --wait
xcrun stapler staple "dist/$asset"
xcrun stapler validate "dist/$asset"
spctl --assess --type install --verbose=2 "dist/$asset"
sudo installer -pkg "dist/$asset" -target /
"/usr/local/bin/lunaris" --version
cmp "$archive/lunaris" /usr/local/bin/lunaris
(cd dist && shasum -a 256 "$asset" >> SHA256SUMS)
