"""Attach real, colour reference photos to every contribute object.

Uses the keyless Openverse API (CC-licensed images). Prefers photos with a
usable thumbnail and skips anything already set. Run from the repo root:

    image_upload_project/venv/Scripts/python.exe scripts/fetch_object_images.py
"""
import os
import sys
import time

import requests
from dotenv import load_dotenv
from pymongo import MongoClient

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(ROOT, "image_upload_project", ".env"))
db = MongoClient(os.getenv("MONGO_URI"))["image_database"]
objects = db["objects"]

QUERIES = {
    "ice-cream": "ice cream cone",
    "vegetable": "fresh vegetables",
    "flower": "colorful flower",
    "car": "red car",
    "house": "house exterior",
    "tree": "green tree",
    "bird": "bird",
    "cupcake": "cupcake",
    "fish": "fish",
    "pizza": "pizza",
    "robot": "toy robot",
    "cake": "birthday cake",
    "kite": "kite",
    "sparrow": "sparrow",
    "burger": "hamburger",
    "speaker": "loudspeaker",
    "bus": "yellow school bus",
}

HEADERS = {"User-Agent": "FruitSketch/1.0 (object reference images)"}


def find_image(query: str):
    for attempt in range(4):
        r = requests.get(
            "https://api.openverse.org/v1/images/",
            params={
                "q": query,
                "license_type": "commercial",
                "page_size": 10,
                "mature": "false",
            },
            headers=HEADERS,
            timeout=25,
        )
        if r.status_code == 429:
            wait = 10 * (attempt + 1)
            print(f"    rate limited, waiting {wait}s")
            time.sleep(wait)
            continue
        if r.status_code != 200:
            print(f"    HTTP {r.status_code}")
            return None, None
        for item in r.json().get("results", []):
            url = item.get("thumbnail") or item.get("url")
            # Prefer colourful photos (jpg/png over svg/sketch line art)
            if not url or url.lower().endswith(".svg"):
                continue
            return url, item.get("creator") or "openverse"
    return None, None


def main():
    added = 0
    for slug, query in QUERIES.items():
        doc = objects.find_one({"slug": slug})
        if not doc:
            continue
        if doc.get("reference_url"):
            print(f"{slug:12s} already has an image")
            continue
        url, source = find_image(query)
        if url:
            objects.update_one(
                {"slug": slug},
                {"$set": {"reference_url": url, "reference_source": source}},
            )
            added += 1
            print(f"{slug:12s} -> {url[:88]}")
        else:
            print(f"{slug:12s} -> no image found")
        time.sleep(2)
    print(f"\n{added} object image(s) added")


if __name__ == "__main__":
    if "--force" in sys.argv:
        objects.update_many({}, {"$unset": {"reference_url": ""}})
        print("cleared existing reference_url values")
    main()
