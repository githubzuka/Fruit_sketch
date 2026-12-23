"""One-off: clear broken Openverse reference_url values from contribute objects.

Those URLs all return HTTP 403 now, so the Contribute cards showed broken
images. The cards now use the bundled extracted sketches in
src/assets/objects/ instead.
"""
import os

from dotenv import load_dotenv
from pymongo import MongoClient

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(ROOT, "image_upload_project", ".env"))

db = MongoClient(os.getenv("MONGO_URI"))["image_database"]
objects = db["objects"]

res = objects.update_many(
    {"reference_url": {"$regex": "^https://api\\.openverse\\.org/"}},
    {"$unset": {"reference_url": "", "reference_source": ""}},
)
print("cleared broken openverse refs:", res.modified_count)
for doc in objects.find():
    print(f"{doc.get('slug'):12s} | {doc.get('reference_url')}")
