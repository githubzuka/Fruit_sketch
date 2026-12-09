from pymongo import MongoClient
import os
from dotenv import load_dotenv
load_dotenv(r"c:\Users\admin\Desktop\set\image_upload_project\.env")
c = MongoClient(os.getenv("MONGO_URI"))["image_database"]
c["objects"].update_one({"slug": "fish"}, {"$set": {"emoji": "🐟"}})
c["objects"].update_one({"slug": "pizza"}, {"$set": {"emoji": "🍕"}})
print([d["slug"] + d["emoji"] for d in c["objects"].find()])