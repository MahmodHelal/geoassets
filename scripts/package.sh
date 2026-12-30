#!/usr/bin/env bash
# DEC-101: makes the delivery package release/geoassets-<version>.zip (not committed).
# Usage: scripts/package.sh v1.0     Needs Docker and a clean working tree.
# Inside: the built application image, the Compose file, settings example, backup scripts and INSTALL.
set -euo pipefail
cd "$(dirname "$0")/.."
version="${1:-}"
[[ "$version" =~ ^v[0-9]+\.[0-9]+(\.[0-9]+)?$ ]] || { echo "Usage: scripts/package.sh v1.0"; exit 2; }
[ -z "$(git status --porcelain)" ] || { echo "Commit or remove your changes first: the package must match a commit."; exit 1; }

name="geoassets-$version"
work="release/.work"
rm -rf "$work"
mkdir -p "$work"
trap 'rm -rf "$work"' EXIT

# MAP_TILE_* are empty on purpose: a private .env must not end up in the image.
MAP_TILE_URL="" MAP_TILE_ATTRIBUTION="" docker compose --env-file .env.example build \
  --build-arg MAP_TILE_URL= --build-arg MAP_TILE_ATTRIBUTION= app
docker save geoassets-app:local | gzip >"$work/geoassets-app-image.tar.gz"
cp docs/06-release/INSTALL.md "$work/INSTALL.md"
cp docs/06-release/client-copy-ar/INSTALL_AR.md "$work/INSTALL_AR.md"
# Links to repository files do not work inside the package: point them to GitHub.
web="https://github.com/MahmodHelal/geoassets/blob/main"
sed -e "s,](\.\./\.\./,]($web/,g" -e "s,](\.\./,]($web/docs/,g" -e "s,](READINESS,]($web/docs/06-release/READINESS,g" \
  docs/06-release/RELEASE_NOTES_v1.0.md >"$work/RELEASE_NOTES.md"
{
  echo "GeoAssets $version"
  echo "Commit: $(git rev-parse HEAD)"
  echo "Image platform: $(docker image inspect geoassets-app:local --format '{{.Os}}/{{.Architecture}}')"
  echo "Source: https://github.com/MahmodHelal/geoassets"
} >"$work/VERSION.txt"
(cd "$work" && sha256sum geoassets-app-image.tar.gz >SHA256SUMS)

args=()
for f in geoassets-app-image.tar.gz INSTALL.md INSTALL_AR.md RELEASE_NOTES.md VERSION.txt SHA256SUMS; do
  args+=("--add-file=$work/$f")
done
git -c core.autocrlf=false archive --format=zip --prefix="$name/" "${args[@]}" -o "release/$name.zip" HEAD \
  docker-compose.yml .env.example docker scripts/backup.sh scripts/backup.ps1 scripts/restore.sh scripts/restore.ps1 \
  THIRD_PARTY_NOTICES.md
(cd release && sha256sum "$name.zip" >"$name.zip.sha256")
echo "release/$name.zip"
