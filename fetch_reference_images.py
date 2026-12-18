"""Fetch real CC-licensed reference photos via the Openverse API (keyless)
and store them as reference_url for each contribute object.

The .env path is resolved relative to this file so the script works on any
machine (the old hard-coded path only existed on the original author's PC).
"""
import os
import time

import requests
from dotenv import load_dotenv
from pymongo import MongoClient

ROOT = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(ROOT, "image_upload_project", ".env"))

db = MongoClient(os.getenv("MONGO_URI"))["image_database"]
objects = db["objects"]

# Every object slug that needs a reference image.
QUERIES = {
    "ice-cream": "ice cream cone",
    "vegetable": "fresh vegetables",
    "flower": "flower blossom",
    "car": "car",
    "house": "house",
    "tree": "tree",
    "bird": "bird",
    "cupcake": "cupcake",
    "fish": "fish",
    "pizza": "pizza",
    "robot": "toy robot",
    "cake": "birthday cake",
    "kite": "kite flying",
    "sparrow": "sparrow bird",
    "burger": "hamburger",
    "speaker": "loudspeaker",
}

HEADERS = {"User-Agent": "FruitSketch/1.0 (dataset reference images)"}


def fetch_one(query: str, retries: int = 4):
    for attempt in range(retries):
        r = requests.get(
            "https://api.openverse.org/v1/images/",
            params={"q": query, "license_type": "commercial", "page_size": 8},
            headers=HEADERS,
            timeout=20,
        )
        if r.status_code == 429:
            wait = 8 * (attempt + 1)
            print(f"    rate limited, retrying in {wait}s...")
            time.sleep(wait)
            continue
        r.raise_for_status()
        for item in r.json().get("results", []):
            url = item.get("thumbnail") or item.get("url")
            if url:
                return url, item.get("foreign_landing_url", "openverse")
        return None, None
    return None, None


def main():
    ok, failed = 0, 0
    for slug, query in QUERIES.items():
        if objects.find_one({"slug": slug}) is None:
            print(f"{slug:12s} -> object not in database, skipped")
            continue
        existing = objects.find_one({"slug": slug}).get("reference_url")
        if existing:
            print(f"{slug:12s} -> already has a reference, skipped")
            continue
        try:
            url, source = fetch_one(query)
            if not url:
                failed += 1
                print(f"{slug:12s} -> no usable image")
                continue
            objects.update_one(
                {"slug": slug},
                {"$set": {"reference_url": url, "reference_source": source}},
            )
            ok += 1
            print(f"{slug:12s} -> {url[:88]}")
            time.sleep(2)
        except Exception as e:  # noqa: BLE001
            failed += 1
            print(f"{slug:12s} FAIL: {str(e)[:100]}")
    print(f"\n{ok} reference image(s) stored, {failed} failed")


if __name__ == "__main__":
    main()
