"""Build the Photos grid from images/, optionally watching for local edits."""
import argparse
import hashlib
import html
import json
from pathlib import Path
import subprocess
import tempfile
import time

from PIL import Image, ImageOps
from pillow_heif import register_heif_opener

register_heif_opener()

ROOT = Path(__file__).resolve().parents[1]
IMAGES = ROOT / 'images'
CAPTIONS = ROOT / 'scripts/captions.json'
FORMATS = {'.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'}


def sources():
    return {p.relative_to(IMAGES).as_posix(): p for p in IMAGES.rglob('*')
            if p.suffix.lower() in FORMATS and p.is_file() and not p.is_symlink()}


def thumbnail(source, target):
    if target.exists():
        with Image.open(target) as photo:
            return photo.size
    with tempfile.TemporaryDirectory() as tmp:
        if source.suffix.lower() in {'.heic', '.heif'}:
            decoded = Path(tmp) / 'photo.png'
            with Image.open(source) as image:
                image = ImageOps.exif_transpose(image)
                image.convert('RGB').save(decoded, 'PNG')
            # subprocess.run(['heif-convert', source, decoded], check=True, stdout=subprocess.DEVNULL)
            source = decoded if decoded.exists() else sorted(Path(tmp).glob('photo*.png'))[0]
        with Image.open(source) as photo:
            photo.thumbnail((1800, 1800), Image.Resampling.LANCZOS)
            output = ImageOps.exif_transpose(photo)
            output.info.clear()
            output.save(target, 'WEBP', quality=84)
            return output.size


def build(files):
    captions = json.loads(CAPTIONS.read_text())
    # New files come first. Preserve the curated order of captioned photos.
    order = sorted(files.keys() - captions.keys(), key=str.casefold)
    order.extend(name for name in captions if name in files)
    folder = ROOT / 'gallery'
    folder.mkdir(exist_ok=True)
    cards = []
    for i, name in enumerate(order):
        source = files[name]
        digest = hashlib.sha256(source.read_bytes()).hexdigest()[:20]
        target = folder / f'{digest}.webp'
        try:
            width, height = thumbnail(source, target)
        except (subprocess.CalledProcessError, OSError) as e:
            print(f"WARNING: Skipping {source}: {e}")
            continue        
        
        url = target.relative_to(ROOT).as_posix()
        alt = html.escape(captions.get(name, source.stem.replace('_', ' ').replace('-', ' ')))
        lazy = '' if i in (0, len(order)//2, (len(order)+1)//2) else ' loading="lazy"'
        cards.append(f'            <a href="{url}">\n'
                     f'                <img src="{url}" width="{width}" height="{height}"{lazy} alt="{alt}">\n'
                     '            </a>')
    page = ROOT / 'photos.html'
    text = page.read_text()
    start = text.index('        <div class="gallery">\n') + len('        <div class="gallery">\n')
    end = text.index('        </div>', start)
    updated = text[:start] + ''.join(card + '\n' for card in cards) + text[end:]
    if updated != text:
        page.write_text(updated)
    print(f'Built gallery with {len(cards)} photos.', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--watch', action='store_true')
    args = parser.parse_args()
    previous = None
    while True:
        files = sources()
        state = {p: p.stat().st_mtime_ns for p in [CAPTIONS, *files.values()]}
        if state != previous:
            try:
                build(files)
                previous = state
            except (OSError, subprocess.CalledProcessError, ValueError) as error:
                if not args.watch:
                    raise
                print(error, flush=True)
        if not args.watch:
            break
        time.sleep(2)
