"""Remove QA/smoke-test users and their data from the database."""
import os
import re

from dotenv import load_dotenv
from pymongo import MongoClient

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(ROOT, "image_upload_project", ".env"))
db = MongoClient(os.getenv("MONGO_URI"))["image_database"]

PATTERN = re.compile(r"^(qa_|smoketest)")
qa_users = [u for u in db["users"].find() if PATTERN.match(u.get("email", ""))]
emails = [u["email"] for u in qa_users]
names = [u.get("name") for u in qa_users]

if emails:
    db["users"].delete_many({"email": {"$in": emails}})
    db["usage"].delete_many({"email": {"$in": emails}})
    db["drawings"].delete_many({"contributor_email": {"$in": emails}})
    if names:
        db["contributors"].delete_many({"name": {"$in": names}})

# Objects created by QA runs start with "Qa"
objs = db["objects"].delete_many({"slug": {"$regex": "^qa"}})

print(f"removed {len(emails)} test user(s), {objs.deleted_count} test object(s)")
print("users left:", [u["name"] for u in db["users"].find()])
