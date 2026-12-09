#!/bin/sh
# Render the first page of the CV PDF to a WebP image, shown on the cave's scroll.
set -eu

usage() {
    cat <<'EOF'
Usage: scripts/cv-image.sh [PDF] [OUTPUT]
       scripts/cv-image.sh -h | --help

Renders page 1 of the CV to a WebP image. Run it again after changing the CV PDF.

Arguments:
  PDF      the CV (default: src/assets/contact/AmbroiseJACQUEMET_CV.pdf)
  OUTPUT   the image to write (default: src/assets/contact/cv.webp)

Requires: pdftoppm (poppler-utils) and magick (ImageMagick) in PATH.
No environment variables.

Example:
  scripts/cv-image.sh
EOF
}

case "${1:-}" in -h|--help) usage; exit 0 ;; esac

pdf=${1:-src/assets/contact/AmbroiseJACQUEMET_CV.pdf}
out=${2:-src/assets/contact/cv.webp}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

pdftoppm -r 160 -png -f 1 -l 1 -singlefile "$pdf" "$tmp/cv"
magick "$tmp/cv.png" -quality 82 "$out"
echo "wrote $out"
