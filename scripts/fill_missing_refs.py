"""Fill in missing real reference photos for the remaining contribute objects.

Only touches objects that have no `reference_url` yet, setting one vetted
Openverse thumbnail per object (same format the Contribute cards expect).
Run from the repo root:
    image_upload_project/venv/Scripts/python.exe scripts/fill_missing_refs.py
"""
import os
from dotenv import load_dotenv
from pymongo import MongoClient

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(ROOT, "image_upload_project", ".env"))
db = MongoClient(os.getenv("MONGO_URI"))["image_database"]
objects = db["objects"]

# slug -> (thumbnail url, creator)
UPDATES = {
    "robot": ("https://api.openverse.org/v1/images/07a21ca1-b5fc-47bc-b349-de80d20cd95d/thumb/", "Images George Rex"),
    "cake": ("https://api.openverse.org/v1/images/fdfaab28-ffe8-429c-92dc-af0d600beb67/thumb/", "openverse"),
    "sparrow": ("https://api.openverse.org/v1/images/8da8b9a7-c3d8-4b15-998a-fb412e9244f8/thumb/", "whologwhy"),
    "burger": ("https://api.openverse.org/v1/images/7f1290f7-ae31-4758-aeb1-739603262cd5/thumb/", "openverse"),
    "speaker": ("https://api.openverse.org/v1/images/57b2febf-1a22-4512-81d0-658f483f5f8e/thumb/", "openverse"),
    "bus": ("https://api.openverse.org/v1/images/cb8bb1e9-2113-4dbc-81d1-e8a786feab7a/thumb/", "openverse"),
}

changed = 0
for slug, (url, source) in UPDATES.items():
    doc = objects.find_one({"slug": slug})
    if not doc:
        print(f"{slug:10s} missing in database")
        continue
    if doc.get("reference_url"):
        print(f"{slug:10s} already has a photo")
        continue
    objects.update_one({"_id": doc["_id"]}, {"$set": {"reference_url": url, "reference_source": source}})
    changed += 1
    print(f"{slug:10s} -> {url}")

print(f"\n{changed} reference photo(s) added")
