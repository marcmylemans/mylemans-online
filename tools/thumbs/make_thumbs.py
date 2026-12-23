#!/usr/bin/env python3
"""Small WebP versions of the post covers, for the blog list, homepage cards and search.

Run from the repo root after adding a post or changing a cover:

    pip install pillow
    python3 tools/thumbs/make_thumbs.py

Writes assets/img/thumbs/<width>/... and _data/thumbs.json, and removes versions of covers
that are no longer used. Commit both. A cover without a small version still works: the site
then shows the original.
"""
import glob
import hashlib
import json
import os
import re

from PIL import Image, ImageOps

WIDTHS = (360, 720)
OUT = "assets/img/thumbs"
DATA = "_data/thumbs.json"


def covers():
    found = set()
    for post in glob.glob("_posts/*.md"):
        front = open(post, encoding="utf-8").read().split("---", 2)[1]
        if re.search(r"^published:\s*false", front, re.M):
            continue
        m = re.search(r"^image:[^\n]*?(/assets/[^,}\s\"']+)", front, re.M) or re.search(
            r"^image:\s*\n(?:\s+.*\n)*?\s+path:\s*[\"']?(/assets/[^\s\"']+)", front, re.M)
        if m:
            found.add(m[1])
    config = open("_config.yml", encoding="utf-8").read()
    found.add(re.search(r"^default_image:\s*(\S+)", config, re.M)[1])
    return sorted(found)


def main():
    old = json.load(open(DATA, encoding="utf-8")) if os.path.exists(DATA) else {}
    data, keep, made = {}, set(), 0
    for cover in covers():
        source = cover.lstrip("/")
        if not os.path.exists(source) or source.endswith((".svg", ".gif")):
            print("skipped:", cover)
            continue
        sha = hashlib.sha256(open(source, "rb").read()).hexdigest()[:12]
        image, files = None, {}
        for width in WIDTHS:
            target = f"{OUT}/{width}/{cover.split('/assets/img/', 1)[-1]}.webp"
            if old.get(cover, {}).get("sha") != sha or not os.path.exists(target):
                if image is None:
                    image = ImageOps.exif_transpose(Image.open(source))
                    image = image.convert("RGBA" if "A" in image.getbands() or "transparency" in image.info else "RGB")
                if image.width < width:
                    continue  # never enlarge
                os.makedirs(os.path.dirname(target), exist_ok=True)
                height = round(image.height * width / image.width)
                image.resize((width, height), Image.LANCZOS).save(target, "WEBP", quality=80, method=6)
                made += 1
            keep.add(target)
            files[str(width)] = "/" + target
        if files:
            data[cover] = {"sha": sha, "w": Image.open(source).width, **files}
    for path in glob.glob(f"{OUT}/**/*.webp", recursive=True):
        if path not in keep:
            os.remove(path)
            print("removed:", path)
    with open(DATA, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=1, sort_keys=True)
        f.write("\n")
    print(f"{len(data)} covers, {made} files made")


if __name__ == "__main__":
    main()
