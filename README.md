# Personal Website Readme
Hello there
## Photos

Set GitHub Settings → Pages → Build and deployment → Source to GitHub Actions.
Push photos in `images/` or any subfolder to main. The Pages workflow rebuilds
the gallery from JPEG, PNG, WebP, HEIC and HEIF files. Removing a photo removes
its entry on the next build. Original files in this public repository are public,
including any embedded metadata. Keep icons in `symbols/`.

For local previews, install Python 3 with Pillow and heif-convert (libheif-examples).
Run `python3 scripts/gallery.py --watch` and refresh photos.html after changes.
Omit --watch for a single build. The generator updates the grid in photos.html
and writes browser-compatible copies in gallery/. Optional descriptions go in
scripts/captions.json, keyed by path relative to images/. Uncaptioned files appear
first in alphabetical order.
