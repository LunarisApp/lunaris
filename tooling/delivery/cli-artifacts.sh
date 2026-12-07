#!/usr/bin/env bash
set -euo pipefail

target=$1
version=${PRODUCT_VERSION:?PRODUCT_VERSION is required}
case "$target" in
  x86_64-pc-windows-msvc)
    binary=lunaris.exe
    extension=zip
    installer="lunaris-cli-$version-$target.msi"
    ;;
  x86_64-unknown-linux-gnu|aarch64-unknown-linux-gnu)
    binary=lunaris
    extension=tar.gz
    installer="lunaris-cli-$version-$target.deb"
    ;;
  *) echo "Unsupported CLI release target: $target" >&2; exit 1 ;;
esac

package_dir="dist/package"
asset="lunaris-cli-$version-$target.$extension"
mkdir -p "$package_dir"
cp "target/$target/release/$binary" "apps/cli/LICENSE" "$package_dir/"
cargo about generate \
  --manifest-path apps/cli/Cargo.toml \
  --config apps/cli/about.toml \
  --target "$target" \
  --locked \
  --fail \
  --output-file "$package_dir/THIRD-PARTY-LICENSES.txt" \
  apps/cli/about.hbs

if [[ $extension == zip ]]; then
  windows_tar="$(cygpath -u -S)/tar.exe"
  "$windows_tar" -a -cf "dist/$asset" -C "$package_dir" "$binary" LICENSE THIRD-PARTY-LICENSES.txt
  "$windows_tar" -tf "dist/$asset"
  powershell.exe -NoProfile -File tooling/delivery/cli-msi.ps1 -Version "$version" -Output "dist/$installer"
else
  tar -czf "dist/$asset" -C "$package_dir" "$binary" LICENSE THIRD-PARTY-LICENSES.txt
  tar -tzf "dist/$asset"

  case "$target" in
    x86_64-*) architecture=amd64 ;;
    aarch64-*) architecture=arm64 ;;
  esac
  root="dist/deb-root"
  mkdir -p "$root/DEBIAN"
  install -Dm755 "$package_dir/$binary" "$root/usr/bin/lunaris"
  for notice in LICENSE THIRD-PARTY-LICENSES.txt; do
    install -Dm644 "$package_dir/$notice" "$root/usr/share/doc/lunaris-cli/$notice"
  done
  cat > "$root/DEBIAN/control" <<EOF
Package: lunaris-cli
Version: $version
Architecture: $architecture
Maintainer: Lunaris <roman@lunaris.app>
Section: utils
Priority: optional
Depends: libc6 (>= 2.39), libgcc-s1
Description: Lunaris command-line client and MCP server
EOF
  dpkg-deb --root-owner-group --build "$root" "dist/$installer"
fi
(cd dist && sha256sum "$asset" "$installer" > SHA256SUMS)
