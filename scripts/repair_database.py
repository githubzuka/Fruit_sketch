"""Repair the image_database collections so the Contribute page reads cleanly.

Fixes:
  * Objects that fell back to the generic pencil emoji (auto_emoji_for did not
    know "robot", "burger", "kite", "sparrow", "speaker", "cake") are re-tagged.
  * Test accounts left over from automated runs ("FlowTest", "UITest") are
    removed so the admin user list only shows real accounts.
  * Reports how many objects still miss a reference image.

Run:  image_upload_project/venv/Scripts/python.exe scripts/repair_database.py
"""
import os
import sys

from dotenv import load_dotenv
from pymongo import MongoClient

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "image_upload_project"))

load_dotenv(os.path.join(ROOT, "image_upload_project", ".env"))

# Reuse the backend's own emoji keyword table so the repair stays in sync.
from app import auto_emoji_for  # noqa: E402

EMOJI_FIX = {
    "robot": "🤖",
    "cake": "🍰",
    "kite": "🪁",
    "sparrow": "🐦",
    "burger": "🍔",
    "speaker": "🔊",
}

TEST_USER_NAMES = ("FlowTest", "UITest")


def main() -> int:
    db = MongoClient(os.getenv("MONGO_URI"))["image_database"]
    objects = db["objects"]
    users = db["users"]

    # 1. Re-tag objects whose emoji is the generic fallback.
    fixed = 0
    for doc in objects.find({"$or": [{"emoji": {"$in": ["✏️", "", None]}}, {"emoji": {"$exists": False}}]}):
        slug = doc["slug"]
        new_emoji = EMOJI_FIX.get(slug) or auto_emoji_for(doc.get("name", slug))
        objects.update_one({"_id": doc["_id"]}, {"$set": {"emoji": new_emoji}})
        print(f"emoji  {slug:12s} -> {new_emoji}")
        fixed += 1

    # 2. Remove throwaway test accounts.
    removed = 0
    for name in TEST_USER_NAMES:
        result = users.delete_many({"name": name})
        if result.deleted_count:
            print(f"users  removed {result.deleted_count} {name} test account(s)")
            removed += result.deleted_count

    # 3. Report reference-image coverage.
    total = objects.count_documents({})
    with_ref = objects.count_documents({"reference_url": {"$exists": True, "$nin": [None, ""]}})
    print(f"\nobjects: {total} total, {with_ref} with reference image, {total - with_ref} without")
    print(f"fixed {fixed} emoji(s), removed {removed} test user(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
