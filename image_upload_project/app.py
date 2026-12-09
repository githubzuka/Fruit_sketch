
import os
import re
import hashlib
import secrets
from flask import Flask, request, jsonify, render_template, session
from flask_cors import CORS
from pymongo import MongoClient
from dotenv import load_dotenv
import cloudinary
import cloudinary.uploader
from datetime import datetime, timezone
from bson import ObjectId

load_dotenv()

app = Flask(__name__)
CORS(app, supports_credentials=True)  # allow the Vite dev server to call this API with cookies
app.secret_key = os.getenv("FLASK_SECRET_KEY", secrets.token_hex(32))  # for session auth

# Maximum upload size: 5 MB
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024

# Connect Cloudinary
cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key=os.getenv("CLOUDINARY_API_KEY"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET"),
    secure=True
)

# Connect MongoDB
client = MongoClient(os.getenv("MONGO_URI"))
db = client["image_database"]
images_collection = db["images"]
objects_collection = db["objects"]            # custom contribute objects (ice cream, vegetable, ...)
drawings_collection = db["drawings"]          # contributed sketch images per object
contributors_collection = db["contributors"]  # per-user contribution stats
users_collection = db["users"]                # accounts (hashed passwords)

IMAGES_PER_DATASET = 5
ADMIN_EMAIL = "admin@fruitsketch.com"
ADMIN_PASSWORD = "admin123"

# Friendly emoji auto-selected for newly added objects (matched by keyword).
EMOJI_KEYWORDS = {
    "car": "🚗", "truck": "🚚", "bus": "🚌", "train": "🚂", "plane": "✈️", "boat": "⛵", "ship": "🚢",
    "cat": "🐱", "dog": "🐶", "bird": "🐦", "fish": "🐠", "lion": "🦁", "tiger": "🐯", "bear": "🐻",
    "elephant": "🐘", "monkey": "🐵", "rabbit": "🐰", "horse": "🐴", "cow": "🐮", "pig": "🐷",
    "flower": "🌸", "rose": "🌹", "tree": "🌳", "leaf": "🍃", "plant": "🪴", "cactus": "🌵",
    "house": "🏠", "home": "🏠", "castle": "🏰", "bridge": "🌉", "school": "🏫",
    "pizza": "🍕", "cake": "🍰", "cupcake": "🧁", "ice": "🍦", "burger": "🍔", "apple": "🍎",
    "banana": "🍌", "grape": "🍇", "mango": "🥭", "orange": "🍊", "strawberry": "🍓", "fruit": "🍓",
    "vegetable": "🥕", "carrot": "🥕", "corn": "🌽", "egg": "🥚", "bread": "🍞", "milk": "🥛",
    "sun": "☀️", "moon": "🌙", "star": "⭐", "cloud": "☁️", "rain": "🌧️", "snow": "❄️", "rainbow": "🌈",
    "heart": "❤️", "balloon": "🎈", "gift": "🎁", "book": "📚", "pencil": "✏️", "ball": "⚽",
    "robot": "🤖", "rocket": "🚀", "kite": "🪁", "drum": "🥁", "guitar": "🎸", "crown": "👑",
    "sparrow": "🐦", "birdhouse": "🏡", "butterfly": "🦋", "bee": "🐝", "snail": "🐌", "turtle": "🐢",
}


def auto_emoji_for(name):
    lowered = name.lower()
    for keyword, emoji_char in EMOJI_KEYWORDS.items():
        if keyword in lowered:
            return emoji_char
    return "🎨"


def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.sha256((salt + password).encode()).hexdigest()
    return f"{salt}${digest}"


def verify_password(password, stored):
    try:
        salt, digest = stored.split("$", 1)
    except ValueError:
        return False
    return secrets.compare_digest(hash_password(password, salt).split("$")[1], digest)


def current_user():
    email = session.get("user_email")
    if not email:
        return None
    return users_collection.find_one({"email": email.lower()})

DEFAULT_OBJECTS = [
    {"slug": "ice-cream", "name": "Ice Cream", "emoji": "🍦"},
    {"slug": "vegetable", "name": "Vegetable", "emoji": "🥕"},
    {"slug": "flower", "name": "Flower", "emoji": "🌸"},
    {"slug": "car", "name": "Car", "emoji": "🚗"},
    {"slug": "house", "name": "House", "emoji": "🏠"},
    {"slug": "tree", "name": "Tree", "emoji": "🌳"},
    {"slug": "bird", "name": "Bird", "emoji": "🐦"},
    {"slug": "cupcake", "name": "Cupcake", "emoji": "🧁"},
]


def ensure_default_objects():
    if objects_collection.count_documents({}) == 0:
        objects_collection.insert_many(DEFAULT_OBJECTS)


# Allowed image extensions
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}


def allowed_file(filename):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )


@app.route("/")
def home():
    return render_template("upload.html")


@app.route("/upload", methods=["POST"])
def upload_image():

    # Get custom name
    name = request.form.get("name", "").strip()

    # Get uploaded image
    file = request.files.get("image")

    if not name:
        return jsonify({"error": "Image name is required"}), 400

    if not file or not file.filename:
        return jsonify({"error": "Please select an image"}), 400

    if not allowed_file(file.filename):
        return jsonify({"error": "Invalid image extension"}), 400

    try:
        # Upload actual image to Cloudinary
        result = cloudinary.uploader.upload(
            file,
            folder="user_images",
            resource_type="image"
        )

        # Save image details in MongoDB
        image_data = {
            "name": name,
            "image_url": result["secure_url"],
            "public_id": result["public_id"],
            "created_at": datetime.now(timezone.utc)
        }

        saved = images_collection.insert_one(image_data)

        return jsonify({
            "message": "Image uploaded successfully!",
            "id": str(saved.inserted_id),
            "name": name,
            "image_url": result["secure_url"]
        }), 201

    except Exception:
        app.logger.exception("Image upload failed")
        return jsonify({"error": "Image upload failed"}), 500


@app.route("/auth/signup", methods=["POST"])
def auth_signup():
    data = request.get_json(silent=True) or request.form
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if not name or not email or not password:
        return jsonify({"error": "Name, email and password are required"}), 400
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        return jsonify({"error": "Enter a valid email address"}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400
    if users_collection.find_one({"email": email}):
        return jsonify({"error": "An account with that email already exists"}), 409
    if users_collection.find_one({"name": {"$regex": f"^{re.escape(name)}$", "$options": "i"}}):
        return jsonify({"error": "That name is already taken — please pick another"}), 409

    # Role comes from the signup form: "user" (child/artist) or "parent".
    role = str(data.get("role", "user")).strip().lower()
    if role not in ("user", "parent"):
        role = "user"

    doc = {
        "name": name,
        "email": email,
        "password": hash_password(password),
        "role": role,
        "created_at": datetime.now(timezone.utc),
    }
    users_collection.insert_one(doc)
    session["user_email"] = email
    return jsonify({"message": "Account created", "name": name, "email": email, "role": role}), 201


@app.route("/auth/login", methods=["POST"])
def auth_login():
    data = request.get_json(silent=True) or request.form
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    user = users_collection.find_one({"email": email})
    if not user or not verify_password(password, user["password"]):
        return jsonify({"error": "Wrong email or password"}), 401

    session["user_email"] = email
    return jsonify({"message": "Signed in", "name": user["name"], "email": email, "role": user.get("role", "user")})


@app.route("/auth/logout", methods=["POST"])
def auth_logout():
    session.pop("user_email", None)
    return jsonify({"message": "Signed out"})


@app.route("/auth/me", methods=["GET"])
def auth_me():
    user = current_user()
    if not user:
        return jsonify({"signedIn": False}), 200
    return jsonify({"signedIn": True, "name": user["name"], "email": user["email"], "role": user.get("role", "user")})


@app.route("/search")
def search_image():

    name = request.args.get("name", "").strip()

    if not name:
        return jsonify({"error": "Enter an image name"}), 400

    images = images_collection.find({
        "name": {
            "$regex": "^" + re.escape(name) + "$",
            "$options": "i"
        }
    })

    results = []

    for img in images:
        results.append({
            "id": str(img["_id"]),
            "name": img["name"],
            "image_url": img["image_url"]
        })

    return jsonify(results)


@app.route("/objects", methods=["POST"])
def add_object():
    name = request.form.get("name", "").strip()
    emoji = request.form.get("emoji", "").strip()
    reference = request.files.get("reference")  # optional real reference image
    if not name:
        return jsonify({"error": "Object name is required"}), 400
    if not re.match(r"^[\w\s-]+$", name):
        return jsonify({"error": "Letters, numbers and spaces only"}), 400

    slug = re.sub(r"\s+", "-", name.lower()).strip("-")
    if objects_collection.find_one({"slug": slug}):
        return jsonify({"error": "That object already exists"}), 409

    # Auto-pick a friendly emoji if the client didn't send one.
    if not emoji:
        emoji = auto_emoji_for(name)

    doc = {"slug": slug, "name": name.title(), "emoji": emoji}

    # Optional: a real reference photo uploaded with the object
    if reference and reference.filename and allowed_file(reference.filename):
        try:
            result = cloudinary.uploader.upload(reference, folder="user_images/references", resource_type="image")
            doc["reference_url"] = result["secure_url"]
        except Exception:
            app.logger.exception("Reference upload failed (object saved without it)")

    saved = objects_collection.insert_one(doc)
    return jsonify({"message": "Object added", "id": str(saved.inserted_id), **doc}), 201


@app.route("/objects/<slug>/reference", methods=["POST"])
def set_object_reference(slug):
    """Attach or replace the real reference image for an object."""
    if (current_user() or {}).get("role") != "admin":
        return jsonify({"error": "Admin access only"}), 403
    doc = objects_collection.find_one({"slug": slug})
    if not doc:
        return jsonify({"error": "Object not found"}), 404
    file = request.files.get("reference")
    if not file or not file.filename or not allowed_file(file.filename):
        return jsonify({"error": "Please select an image"}), 400
    try:
        result = cloudinary.uploader.upload(file, folder="user_images/references", resource_type="image")
        objects_collection.update_one({"slug": slug}, {"$set": {"reference_url": result["secure_url"]}})
        return jsonify({"message": "Reference updated", "reference_url": result["secure_url"]}), 200
    except Exception:
        app.logger.exception("Reference upload failed")
        return jsonify({"error": "Image upload failed"}), 500


@app.route("/drawings", methods=["POST"])
def submit_drawing():
    """Contribute a sketch: image to Cloudinary, record to MongoDB."""
    user = current_user()
    if not user:
        return jsonify({"error": "Sign in to contribute"}), 401

    object_slug = request.form.get("object", "").strip().lower()
    contributor = user["name"]
    file = request.files.get("image")

    if not object_slug:
        return jsonify({"error": "Object is required"}), 400
    if objects_collection.find_one({"slug": object_slug}) is None:
        return jsonify({"error": "Unknown object"}), 404
    if not file or not file.filename:
        return jsonify({"error": "Please select an image"}), 400
    if not allowed_file(file.filename):
        return jsonify({"error": "Invalid image extension"}), 400

    try:
        result = cloudinary.uploader.upload(
            file,
            folder="user_images/drawings",
            resource_type="image",
        )

        doc = {
            "object_slug": object_slug,
            "contributor": contributor,
            "contributor_email": user["email"],
            "image_url": result["secure_url"],
            "public_id": result["public_id"],
            "created_at": datetime.now(timezone.utc),
        }
        saved = drawings_collection.insert_one(doc)

        # Update contributor stats
        contributors_collection.update_one(
            {"name": contributor},
            {
                "$inc": {"total": 1, f"by_object.{object_slug}": 1},
                "$setOnInsert": {"name": contributor},
            },
            upsert=True,
        )

        count = drawings_collection.count_documents({"object_slug": object_slug})
        stats = contributors_collection.find_one({"name": contributor}) or {}
        return jsonify({
            "message": "Drawing contributed!",
            "id": str(saved.inserted_id),
            "image_url": result["secure_url"],
            "object_count": count,
            "contributor_total": stats.get("total", 1),
        }), 201

    except Exception:
        app.logger.exception("Drawing upload failed")
        return jsonify({"error": "Image upload failed"}), 500


@app.route("/contributors", methods=["GET"])
def list_contributors():
    """Top contributors: ranked by completed datasets (5 images of one object)."""
    docs = contributors_collection.find()
    ranked = []
    for doc in docs:
        by_object = doc.get("by_object", {})
        datasets = sum(1 for count in by_object.values() if count >= IMAGES_PER_DATASET)
        if datasets > 0:
            ranked.append({
                "name": doc["name"],
                "datasets": datasets,
                "total": doc.get("total", 0),
            })
    ranked.sort(key=lambda item: (-item["datasets"], -item["total"]))
    return jsonify(ranked[:20])


@app.route("/objects", methods=["GET"])
def list_objects():
    ensure_default_objects()
    docs = objects_collection.find().sort("name", 1)
    return jsonify([
        {
            "id": str(doc["_id"]),
            "slug": doc["slug"],
            "name": doc["name"],
            "emoji": doc.get("emoji", ""),
            "reference_url": doc.get("reference_url"),
            "image_count": drawings_collection.count_documents({"object_slug": doc["slug"]}),
        }
        for doc in docs
    ])


@app.route("/admin/overview", methods=["GET"])
def admin_overview():
    if (current_user() or {}).get("role") != "admin":
        return jsonify({"error": "Admin access only"}), 403

    users = [
        {
            "name": u.get("name"), "email": u.get("email"), "role": u.get("role", "user"),
            "joined": u.get("created_at").isoformat() if u.get("created_at") else None,
        }
        for u in users_collection.find().sort("created_at", -1)
    ]
    uploads = [
        {
            "id": str(d["_id"]), "object": d.get("object_slug"), "contributor": d.get("contributor"),
            "contributor_email": d.get("contributor_email"), "image_url": d.get("image_url"),
            "featured": d.get("featured", False),
            "created": d.get("created_at").isoformat() if d.get("created_at") else None,
        }
        for d in drawings_collection.find().sort("created_at", -1).limit(200)
    ]
    contributions = []
    for c in contributors_collection.find().sort("total", -1):
        by_object = c.get("by_object", {})
        contributions.append({
            "name": c.get("name"), "total": c.get("total", 0),
            "datasets": sum(1 for v in by_object.values() if v >= IMAGES_PER_DATASET),
            "by_object": by_object,
            "featured": c.get("featured", False),
        })
    return jsonify({
        "totals": {
            "users": len(users), "uploads": drawings_collection.count_documents({}),
            "objects": objects_collection.count_documents({}),
        },
        "users": users, "uploads": uploads, "contributions": contributions,
    })


@app.route("/admin/feature-contributor", methods=["POST"])
def admin_feature_contributor():
    if (current_user() or {}).get("role") != "admin":
        return jsonify({"error": "Admin access only"}), 403
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    featured = bool(data.get("featured", True))
    if not name or contributors_collection.find_one({"name": name}) is None:
        return jsonify({"error": "Contributor not found"}), 404
    contributors_collection.update_one({"name": name}, {"$set": {"featured": featured}})
    return jsonify({"message": f"{name} {'added to' if featured else 'removed from'} top contributors"})


@app.route("/admin/feature-image", methods=["POST"])
def admin_feature_image():
    """Showcase a contributed image on the public Top Contributors board."""
    if (current_user() or {}).get("role") != "admin":
        return jsonify({"error": "Admin access only"}), 403
    data = request.get_json(silent=True) or {}
    upload_id = str(data.get("id", ""))
    try:
        oid = ObjectId(upload_id)
    except Exception:
        return jsonify({"error": "Invalid id"}), 400
    doc = drawings_collection.find_one({"_id": oid})
    if not doc:
        return jsonify({"error": "Upload not found"}), 404
    drawings_collection.update_one({"_id": oid}, {"$set": {"featured": bool(data.get("featured", True))}})
    return jsonify({"message": "Upload featured status updated"})


if __name__ == "__main__":
    if users_collection.find_one({"email": ADMIN_EMAIL}) is None:
        users_collection.insert_one({
            "name": "Admin", "email": ADMIN_EMAIL, "password": hash_password(ADMIN_PASSWORD),
            "role": "admin", "created_at": datetime.now(timezone.utc),
        })
    ensure_default_objects()
    app.run(debug=True)
