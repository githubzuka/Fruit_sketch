"""Fetch real CC-licensed reference photos via the Openverse API (keyless)
and store them as reference_url for each contribute object."""
import requests
from pymongo import MongoClient
from dotenv import load_dotenv
import os

load_dotenv(r"c:\Users\admin\Desktop\set\image_upload_project\.env")
db = MongoClient(os.getenv("MONGO_URI"))["image_database"]
objects = db["objects"]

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
}

headers = {"User-Agent": "FruitSketch/1.0 (dataset reference images)"}
for slug, query in QUERIES.items():
    try:
        r = requests.get(
            "https://api.openverse.org/v1/images/",
            params={"q": query, "license_type": "commercial", "page_size": 5},
            headers=headers,
            timeout=20,
        )
        results = r.json().get("results", [])
        if not results:
            print(slug, "-> no results")
            continue
        # pick a mid-size result with a usable thumbnail
        chosen = None
        for item in results:
            if item.get("thumbnail") or item.get("url"):
                chosen = item
                break
        if not chosen:
            print(slug, "-> no usable image")
            continue
        url = chosen.get("thumbnail") or chosen.get("url")
        objects.update_one({"slug": slug}, {"$set": {"reference_url": url, "reference_source": chosen.get("foreign_landing_url", "openverse")}})
        print(slug, "->", url[:90])
    except Exception as e:
        print(slug, "FAIL:", str(e)[:100])
