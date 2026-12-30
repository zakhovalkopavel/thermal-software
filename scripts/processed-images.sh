#!/usr/bin/env bash
# Pack the images of shared/processed into one archive, or put them back from it.
#
#   scripts/processed-images.sh pack
#   scripts/processed-images.sh restore [ARCHIVE]
#
# pack     writes tmp/processed-images/processed-images-<UTC time>.tar.gz
# restore  uses ARCHIVE, or the newest processed-images-*.tar.gz anywhere under tmp/
#          (newest by the time in the file name). Images with the same path are
#          replaced. No other file is changed and nothing is deleted.
#
# Only image files are packed and only image files are accepted back.
# Docs: docs/scripts/PROCESSED_IMAGES.md
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
IMAGES="shared/processed"
OUTPUT="tmp/processed-images"
PREFIX="processed-images-"
IMAGE_REGEX='.*\.(png|jpg|jpeg|webp|tif|tiff)'

cd "$ROOT"

# Read by the EXIT traps, so they are not local to a function.
archive=""
list=""
staging=""

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

pack() {
  mkdir -p "$OUTPUT"
  archive="$OUTPUT/$PREFIX$(date -u +%Y%m%d-%H%M%S).tar.gz"
  list="$(mktemp -p "$OUTPUT" .list.XXXXXX)"
  trap 'rm -f "$list" "$archive.part"' EXIT
  find "$IMAGES" -type f -regextype posix-extended -iregex "$IMAGE_REGEX" -print0 \
    | LC_ALL=C sort -z > "$list"
  [[ -s "$list" ]] || fail "no images found in $IMAGES"
  tar --create --gzip --file "$archive.part" --owner=0 --group=0 --numeric-owner \
    --null --verbatim-files-from --files-from "$list"
  mv "$archive.part" "$archive"
  echo "Packed $(tr -cd '\0' < "$list" | wc -c) images ($(du -h "$archive" | cut -f1)):"
  echo "  $ROOT/$archive"
}

newest_archive() {
  find tmp -type f -regextype posix-extended \
    -regex ".*/$PREFIX[0-9]{8}-[0-9]{6}[^/]*\.tar\.gz" -printf '%f\t%p\n' 2>/dev/null \
    | LC_ALL=C sort | tail -n 1 | cut -f2-
}

# Every entry must be a regular image file below shared/processed.
check_entries() {
  local archive="$1" names types bad
  names="$(tar --list --gzip --quoting-style=literal --file "$archive" 2>/dev/null)" \
    || fail "$archive is damaged or incomplete; upload it again. Nothing was changed."
  [[ -n "$names" ]] || fail "$archive is empty. Nothing was changed."
  types="$(tar --list --verbose --gzip --file "$archive" | cut -c1 | sort -u)"
  [[ "$types" == "-" ]] || fail "$archive holds links or folders, not only files. Nothing was changed."
  bad="$(grep -vEi "^$IMAGES/$IMAGE_REGEX\$" <<< "$names" || true)"
  [[ -z "$bad" ]] || fail "$archive holds files that are not dataset images. Nothing was changed: $bad"
  if grep -qE '(^|/)\.\.(/|$)' <<< "$names"; then
    fail "$archive holds unsafe paths. Nothing was changed."
  fi
}

restore() {
  local file folder count=0
  archive="${1:-}"
  if [[ -z "$archive" ]]; then
    archive="$(newest_archive)"
    [[ -n "$archive" ]] || fail "no $PREFIX*.tar.gz found under $ROOT/tmp"
  fi
  [[ -f "$archive" ]] || fail "archive not found: $archive"
  echo "Archive: $archive"
  check_entries "$archive"

  mkdir -p "$OUTPUT"
  staging="$(mktemp -d -p "$OUTPUT" .restore.XXXXXX)"
  trap 'rm -rf "$staging"' EXIT
  tar --extract --gzip --no-same-owner --file "$archive" --directory "$staging"

  while IFS= read -r -d '' folder; do
    mkdir -p "$folder"
    [[ -w "$folder" ]] || fail "no write access to $folder. No image was replaced."
  done < <(cd "$staging" && find "$IMAGES" -type f -printf '%h\0' | sort -zu)

  while IFS= read -r -d '' file; do
    chmod 644 "$staging/$file"
    mv -fT "$staging/$file" "$file"
    count=$((count + 1))
  done < <(cd "$staging" && find "$IMAGES" -type f -print0)
  echo "Restored $count images into $ROOT/$IMAGES"
}

case "${1:-}" in
  pack) [[ $# -eq 1 ]] || fail "pack takes no arguments"; pack ;;
  restore) [[ $# -le 2 ]] || fail "restore takes one archive at most"; restore "${2:-}" ;;
  *) echo "Usage: $0 pack | restore [ARCHIVE]" >&2; exit 2 ;;
esac
