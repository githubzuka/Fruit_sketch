
import os
import re
import hashlib
import secrets
import sys
from flask import Flask, request, jsonify, render_template, session
from flask_cors import CORS
from pymongo import MongoClient
from dotenv import load_dotenv
import cloudinary
import cloudinary.uploader
from datetime import datetime, timezone
from bson import ObjectId
from predict import predict_bp

# Always resolve .env next to this file, regardless of the working directory.
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

# Fail fast with a helpful message if the required settings are missing.
_missing = [
    key for key in ("MONGO_URI", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET")
    if not os.getenv(key)
]
if _missing:
    sys.exit(
        "Missing required environment variables: " + ", ".join(_missing)
        + "\nCopy .env.example to .env and fill in your credentials."
    )

app = Flask(__name__)

# Allowed origins: localhost for dev + any extra domains from CORS_ORIGINS
# (comma-separated, e.g. https://fruitsketch.onrender.com).
_extra_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
ALLOWED_ORIGINS = [
    "http://localhost:5173", "http://127.0.0.1:5173",
    "http://localhost:5199", "http://127.0.0.1:5199",
    "http://localhost:4173", "http://127.0.0.1:4173",
    "https://drawwithuss.vercel.app",
    *_extra_origins,
]
CORS(app, origins=ALLOWED_ORIGINS, supports_credentials=True)
app.register_blueprint(predict_bp)
app.secret_key = os.getenv("FLASK_SECRET_KEY") or secrets.token_hex(32)  # for session auth

# Maximum upload size: 5 MB
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024

# Session cookies. The frontend (port 5173) and the API (port 5000) are
# different origins even on localhost, so the cookie is sent cross-origin:
# it must be SameSite=None + Secure. Browsers treat http://localhost as a
# secure context, so this works for local dev too; in production both sides
# are HTTPS. Requests that arrive over plain HTTP (e.g. a script calling
# http://localhost:5000 directly) get a non-Secure cookie instead, because
# HTTP clients refuse to send a Secure cookie over an http:// URL.
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "None"
app.config["SESSION_COOKIE_SECURE"] = True


@app.after_request
def _cookie_matches_scheme(response):
    cookie = response.headers.get("Set-Cookie")
    if cookie and "session=" in cookie and not request.is_secure:
        response.headers["Set-Cookie"] = cookie.replace("; Secure", "")
    return response

# Connect Cloudinary
cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key=os.getenv("CLOUDINARY_API_KEY"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET"),
    secure=True
)

# Connect MongoDB
client = MongoClient(os.getenv("MONGO_URI"), serverSelectionTimeoutMS=8000)
db = client["image_database"]
images_collection = db["images"]
objects_collection = db["objects"]            # custom contribute objects (ice cream, vegetable, ...)
drawings_collection = db["drawings"]          # contributed sketch images per object
contributors_collection = db["contributors"]  # per-user contribution stats
users_collection = db["users"]                # accounts (hashed passwords)
usage_collection = db["usage"]                 # per-user drawing usage (2 per mode)

IMAGES_PER_DATASET = 5

# Signed-in accounts can draw as many times as they like in every drawing mode
# (Training, Test, Surprise). Only guests (not signed in) are limited — to 3
# drawings, tracked in the browser (see src/data/guestTrial.js).
DRAWINGS_PER_MODE = None
DRAWING_MODES = ("practice", "test", "bonus")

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
    "speaker": "🔊", "cheese": "🧀", "watermelon": "🍉", "pear": "🍐", "pineapple": "🍍",
    "cherry": "🍒", "lemon": "🍋", "peach": "🍑", "coconut": "🥥", "mushroom": "🍄",
    "mountain": "⛰️", "river": "🏞️", "sea": "🌊", "ocean": "🌊", "lighthouse": "🗼",
    "bicycle": "🚲", "bike": "🚲", "rocket": "🚀", "umbrella": "☂️", "shoes": "👟",
    "hat": "🎩", "glasses": "👓", "watch": "⌚", "key": "🔑", "door": "🚪",
    "window": "🪟", "chair": "🪑", "table": "🪑", "lamp": "💡", "clock": "🕰️",
    "camera": "📷", "phone": "📱", "computer": "💻", "tv": "📺", "music": "🎵",
}


def _extract_reference_photo(object_name):
    """Find a real, downloadable CC-licensed photo for `object_name` (Wikimedia Commons)."""
    import requests
    headers = {"User-Agent": "FruitSketch/1.0 (educational drawing app; object reference images)"}
    api = "https://commons.wikimedia.org/w/api.php"
    for query in (object_name, f"{object_name} photo", f"{object_name} object"):
        try:
            r = requests.get(
                api,
                params={
                    "action": "query", "format": "json", "generator": "search",
                    "gsrsearch": f"filetype:bitmap {query}", "gsrnamespace": 6, "gsrlimit": 12,
                    "prop": "imageinfo", "iiprop": "url|size|mime", "iiurlwidth": 800,
                },
                headers=headers,
                timeout=12,
            )
        except Exception:
            return None
        if r.status_code != 200:
            continue
        pages = r.json().get("query", {}).get("pages", {})
        for page in pages.values():
            ii = (page.get("imageinfo") or [{}])[0]
            url = ii.get("thumburl") or ii.get("url")
            mime = (ii.get("mime") or "").lower()
            if not url or not mime.startswith("image/") or "svg" in mime:
                continue
            w, h = ii.get("width") or 0, ii.get("height") or 0
            if w and h and min(w, h) < 180:
                continue
            return url
    return None


def auto_emoji_for(name):
    lowered = name.lower()
    # Longest keyword first so "ice-cream" wins over "ice" and "birdhouse" over "bird".
    for keyword in sorted(EMOJI_KEYWORDS, key=len, reverse=True):
        if keyword in lowered:
            return EMOJI_KEYWORDS[keyword]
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
    {"slug": "apple", "name": "Apple", "emoji": "🍎"},
    {"slug": "banana", "name": "Banana", "emoji": "🍌"},
    {"slug": "carrot", "name": "Carrot", "emoji": "🥕"},
    {"slug": "fish", "name": "Fish", "emoji": "🐠"},
    {"slug": "flower", "name": "Flower", "emoji": "🌸"},
]

_defaults_ensured = False


def ensure_default_objects():
    global _defaults_ensured
    if _defaults_ensured:
        return
    for obj in DEFAULT_OBJECTS:
        objects_collection.update_one(
            {"slug": obj["slug"]},
            {"$setOnInsert": obj},
            upsert=True,
        )
    _defaults_ensured = True


def ensure_indexes():
    """Indexes that keep the hot read endpoints fast."""
    try:
        drawings_collection.create_index("object_slug")
        drawings_collection.create_index("contributor_email")
        users_collection.create_index("email", unique=True)
        usage_collection.create_index("email", unique=True)
    except Exception:
        app.logger.exception("Index creation skipped")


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

    # Parents must link to their child's account by email.
    child_email = str(data.get("child_email", "")).strip().lower()
    if role == "parent":
        if not child_email:
            return jsonify({"error": "Please add your child's email address"}), 400
        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", child_email):
            return jsonify({"error": "Enter a valid child email address"}), 400
        if child_email == email:
            return jsonify({"error": "Child email must be different from your own"}), 400

    doc = {
        "name": name,
        "email": email,
        "password": hash_password(password),
        "role": role,
        "created_at": datetime.now(timezone.utc),
    }
    if role == "parent":
        doc["child_email"] = child_email
    users_collection.insert_one(doc)
    session["user_email"] = email
    payload = {"message": "Account created", "name": name, "email": email, "role": role}
    if role == "parent":
        payload["child_email"] = child_email
    return jsonify(payload), 201


@app.route("/auth/login", methods=["POST"])
def auth_login():
    data = request.get_json(silent=True) or request.form
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    user = users_collection.find_one({"email": email})
    if not user or not verify_password(password, user["password"]):
        return jsonify({"error": "Wrong email or password"}), 401

    session["user_email"] = email
    payload = {"message": "Signed in", "name": user["name"], "email": email, "role": user.get("role", "user")}
    if user.get("role") == "parent":
        payload["child_email"] = user.get("child_email", "")
    return jsonify(payload)


@app.route("/auth/logout", methods=["POST"])
def auth_logout():
    session.pop("user_email", None)
    return jsonify({"message": "Signed out"})


@app.route("/auth/me", methods=["GET"])
def auth_me():
    user = current_user()
    if not user:
        return jsonify({"signedIn": False}), 200
    payload = {"signedIn": True, "name": user["name"], "email": user["email"], "role": user.get("role", "user")}
    if user.get("role") == "parent":
        payload["child_email"] = user.get("child_email", "")
    return jsonify(payload)


def usage_doc_for(email: str) -> dict:
    """Return {mode: count} for a user, defaulting missing modes to 0."""
    doc = usage_collection.find_one({"email": email}) or {}
    counts = doc.get("counts", {}) if isinstance(doc.get("counts"), dict) else {}
    return {mode: int(counts.get(mode, 0)) for mode in DRAWING_MODES}


def usage_summary(counts: dict) -> dict:
    """Per-mode drawing counts. Signed-in accounts are unlimited, so limits and
    remaining are None (the UI shows "Unlimited")."""
    return {
        "limits": {mode: DRAWINGS_PER_MODE for mode in DRAWING_MODES},
        "used": counts,
        "remaining": {
            mode: (max(0, DRAWINGS_PER_MODE - counts.get(mode, 0)) if DRAWINGS_PER_MODE is not None else None)
            for mode in DRAWING_MODES
        },
        "unlimited": DRAWINGS_PER_MODE is None,
    }


def drawing_level_for(score_pct: float) -> str:
    if score_pct >= 85:
        return "Master Artist"
    if score_pct >= 70:
        return "Rising Artist"
    if score_pct >= 45:
        return "Explorer"
    return "Beginner"


def compute_improvement(reports: list) -> dict:
    """Summarize drawing progress and detect whether scores are improving."""
    if not reports:
        return {
            "trend": "none",
            "delta": 0,
            "average_score": 0,
            "best_score": 0,
            "latest_score": 0,
            "total_practice": 0,
            "matches": 0,
            "current_level": "Beginner",
            "by_fruit": [],
        }

    scores = [int(r.get("confidence", 0)) for r in reports]
    avg_score = round(sum(scores) / len(scores))
    best_score = max(scores)
    latest_score = scores[-1]
    matches = sum(1 for r in reports if r.get("matched_target"))

    if len(scores) == 1:
        trend = "first"
        delta = 0
    else:
        split = max(1, len(scores) // 2)
        earlier_avg = sum(scores[:split]) / split
        recent_avg = sum(scores[split:]) / max(1, len(scores) - split)
        delta = round(recent_avg - earlier_avg)
        if delta >= 4:
            trend = "improving"
        elif delta <= -4:
            trend = "needs_practice"
        else:
            trend = "steady"

    fruit_map = {}
    for r in reports:
        key = str(r.get("target_fruit") or r.get("predicted_fruit") or "fruit").lower()
        fruit_map.setdefault(key, []).append(int(r.get("confidence", 0)))

    by_fruit = []
    for key, fscores in sorted(fruit_map.items()):
        fdelta = fscores[-1] - fscores[0] if len(fscores) > 1 else 0
        by_fruit.append({
            "fruit": key,
            "attempts": len(fscores),
            "first_score": fscores[0],
            "latest_score": fscores[-1],
            "best_score": max(fscores),
            "delta": fdelta,
        })

    return {
        "trend": trend,
        "delta": delta,
        "average_score": avg_score,
        "best_score": best_score,
        "latest_score": latest_score,
        "total_practice": len(reports),
        "matches": matches,
        "current_level": drawing_level_for(avg_score),
        "by_fruit": by_fruit,
    }


@app.route("/profile", methods=["GET"])
def profile():
    """Everything the account screen needs: identity, drawing limits, reports and progress."""
    user = current_user()
    if not user:
        return jsonify({"signedIn": False}), 200

    counts = usage_doc_for(user["email"])
    contributor = contributors_collection.find_one({"name": user["name"]}) or {}
    by_object = contributor.get("by_object", {})
    datasets = sum(1 for value in by_object.values() if value >= IMAGES_PER_DATASET)
    practice_reports = user.get("practice_reports", [])
    return jsonify({
        "signedIn": True,
        "name": user["name"],
        "email": user["email"],
        "role": user.get("role", "user"),
        "joined": user.get("created_at").isoformat() if user.get("created_at") else None,
        "usage": usage_summary(counts),
        "contributions": {"total": contributor.get("total", 0), "datasets": datasets},
        "sketches": user.get("sketches", []),
        "practice_reports": practice_reports,
        "improvement": compute_improvement(practice_reports),
    })


@app.route("/drawings/usage", methods=["GET"])
def drawing_usage():
    user = current_user()
    if not user:
        return jsonify({"error": "Sign in to see your drawing allowance"}), 401
    return jsonify(usage_summary(usage_doc_for(user["email"])))


@app.route("/drawings/usage", methods=["POST"])
def record_drawing_usage():
    """Record one completed drawing in a mode, saving its image & AI report to the user's profile."""
    import json as _json

    user = current_user()
    if not user:
        return jsonify({"error": "Sign in to draw — accounts keep your sketches safe"}), 401

    if request.content_type and "multipart/form-data" in request.content_type:
        mode = str(request.form.get("mode", "")).strip().lower()
        raw_report = request.form.get("report", "")
        try:
            report_in = _json.loads(raw_report) if raw_report else None
        except Exception:
            report_in = None
        image_file = request.files.get("image")
    else:
        data = request.get_json(silent=True) or request.form
        mode = str(data.get("mode", "")).strip().lower()
        report_in = data.get("report") if isinstance(data, dict) else None
        image_file = None

    if mode not in DRAWING_MODES:
        return jsonify({"error": "Unknown drawing mode"}), 400

    email = user["email"]
    counts = usage_doc_for(email)
    if DRAWINGS_PER_MODE is not None and counts[mode] >= DRAWINGS_PER_MODE:
        return jsonify({
            "error": f"You have used all {DRAWINGS_PER_MODE} drawings in {mode} mode",
            **usage_summary(counts),
        }), 429

    saved_report = None
    improvement_delta = None
    if isinstance(report_in, dict):
        image_url = None
        if image_file and image_file.filename and allowed_file(image_file.filename):
            try:
                upload = cloudinary.uploader.upload(
                    image_file,
                    folder="user_images/practice",
                    resource_type="image",
                )
                image_url = upload.get("secure_url")
            except Exception:
                app.logger.exception("Practice drawing upload skipped (saving report without image)")

        confidence_val = int(max(0, min(100, round(float(report_in.get("confidence", 0))))))
        target_fruit = str(report_in.get("target_fruit") or "").strip().lower()
        existing_reports = user.get("practice_reports", [])
        prev_same = [
            r for r in existing_reports
            if target_fruit and str(r.get("target_fruit", "")).lower() == target_fruit
        ]
        if prev_same:
            improvement_delta = confidence_val - int(prev_same[-1].get("confidence", 0))
        elif existing_reports:
            improvement_delta = confidence_val - int(existing_reports[-1].get("confidence", 0))

        saved_report = {
            "id": secrets.token_hex(8),
            "mode": mode,
            "target_fruit": target_fruit,
            "predicted_fruit": str(report_in.get("predicted_fruit") or "").strip().lower(),
            "predicted_label": str(report_in.get("predicted_label") or "").strip()[:40],
            "confidence": confidence_val,
            "rating": str(report_in.get("rating") or "").strip()[:30],
            "tier": str(report_in.get("tier") or "practice").strip()[:20],
            "level": str(report_in.get("level") or drawing_level_for(confidence_val)).strip()[:30],
            "matched_target": bool(report_in.get("matched_target", False)),
            "is_colorful": bool(report_in.get("is_colorful", False)),
            "color_label": str(report_in.get("color_label") or "").strip()[:40],
            "saturation": float(report_in.get("saturation", 0) or 0),
            "message": str(report_in.get("message") or "").strip()[:300],
            "image_url": image_url,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        users_collection.update_one(
            {"email": email},
            {"$push": {"practice_reports": saved_report}},
        )
        # If a guest drawing is replayed after signup, keep its strokes with
        # the report so the profile page can show the actual drawing.
        strokes = report_in.get("strokes")
        if isinstance(strokes, list) and strokes:
            clean = strokes[:400]
            users_collection.update_one(
                {"email": email, "practice_reports.id": saved_report["id"]},
                {"$set": {"practice_reports.$.strokes": clean}},
            )
            saved_report["strokes"] = clean

    counts[mode] += 1
    usage_collection.update_one(
        {"email": email},
        {"$set": {"email": email, "counts": counts, "updated_at": datetime.now(timezone.utc)}},
        upsert=True,
    )
    updated_reports = (user.get("practice_reports", []) + ([saved_report] if saved_report else []))
    return jsonify({
        "message": "Drawing recorded",
        "report": saved_report,
        "improvement_delta": improvement_delta,
        "improvement": compute_improvement(updated_reports),
        **usage_summary(counts),
    }), 201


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


@app.route("/objects/preview-image", methods=["GET"])
def preview_object_image():
    """Extract a real reference photo for an object name (before it is created)."""
    if not current_user():
        return jsonify({"error": "Sign in to add a new object"}), 401
    name = request.args.get("name", "").strip()
    if not name:
        return jsonify({"error": "Object name is required"}), 400
    url = _extract_reference_photo(name)
    if not url:
        return jsonify({"error": "No image found"}), 404
    return jsonify({"name": name.title(), "image_url": url, "source": "openverse"})


@app.route("/objects", methods=["POST"])
def add_object():
    if not current_user():
        return jsonify({"error": "Sign in to add a new object"}), 401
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
    else:
        # No upload: automatically extract a real photo for this object name so
        # it shows up in Contributions with a real image (never just an emoji).
        auto_url = _extract_reference_photo(name)
        if auto_url:
            doc["reference_url"] = auto_url
            try:
                uploaded = cloudinary.uploader.upload(auto_url, folder="user_images/references", resource_type="image")
                doc["reference_url"] = uploaded["secure_url"]
            except Exception:
                app.logger.exception("Auto reference upload failed; keeping source URL")

    saved = objects_collection.insert_one(doc)
    # Build the response explicitly: insert_one() adds an ObjectId "_id" to doc,
    # which jsonify cannot serialise.
    return jsonify({
        "message": "Object added",
        "id": str(saved.inserted_id),
        "slug": slug,
        "name": doc["name"],
        "emoji": doc["emoji"],
        "reference_url": doc.get("reference_url"),
    }), 201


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

        # Push the new sketch onto the user's profile so /profile can list it.
        users_collection.update_one(
            {"email": user["email"]},
            {
                "$push": {
                    "sketches": {
                        "id": str(saved.inserted_id),
                        "object_slug": object_slug,
                        "image_url": result["secure_url"],
                        "created_at": datetime.now(timezone.utc).isoformat(),
                    }
                },
                "$inc": {"sketch_count": 1},
            },
        )

        count = drawings_collection.count_documents({"object_slug": object_slug})
        stats = contributors_collection.find_one({"name": contributor}) or {}
        by_object = stats.get("by_object", {})
        return jsonify({
            "message": "Drawing contributed!",
            "id": str(saved.inserted_id),
            "image_url": result["secure_url"],
            "object_count": count,
            "contributor_total": stats.get("total", 1),
            "profile": {
                "total": stats.get("total", 1),
                "datasets": sum(1 for v in by_object.values() if v >= IMAGES_PER_DATASET),
            },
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


@app.route("/health", methods=["GET"])
def health():
    """Ultra-light endpoint for uptime monitors / keep-alive pings.
    Does not touch MongoDB, so it answers in a few ms and keeps the free
    Render instance from spinning down.
    """
    return jsonify({"status": "ok"})


@app.route("/objects", methods=["GET"])
def list_objects():
    ensure_default_objects()
    docs = list(objects_collection.find().sort("name", 1))
    # Count sketches per object in ONE aggregation instead of one query per
    # object (the N+1 was making /objects take ~5s on the hosted API).
    counts = {
        row["_id"]: row["count"]
        for row in drawings_collection.aggregate([
            {"$group": {"_id": "$object_slug", "count": {"$sum": 1}}}
        ])
    }
    return jsonify([
        {
            "id": str(doc["_id"]),
            "slug": doc["slug"],
            "name": doc["name"],
            "emoji": doc.get("emoji", ""),
            "reference_url": doc.get("reference_url"),
            "image_count": counts.get(doc["slug"], 0),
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


def run_dual_stack(port: int):
    """Serve on both IPv4 and IPv6 loopback so `localhost` never stalls.

    On Windows, `localhost` resolves to ::1 first. Flask's dev server binds
    only one family, so every request waits ~2s for the IPv6 attempt to fail
    before retrying IPv4. Binding :: (with V6ONLY off) covers both at once.
    """
    import socket

    try:
        from werkzeug.serving import BaseWSGIServer, WSGIRequestHandler

        class DualStackServer(BaseWSGIServer):
            address_family = socket.AF_INET6
            allow_reuse_address = True

            def server_bind(self):
                try:
                    self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
                except (AttributeError, OSError):
                    pass
                super().server_bind()

        server = DualStackServer("::", port, app, handler=WSGIRequestHandler)
        print(f" * FruitSketch API running on http://localhost:{port} (IPv4 + IPv6)")
        server.serve_forever()
    except Exception as exc:  # noqa: BLE001 - fall back to the plain server
        print(f"dual-stack bind failed ({exc}); falling back to 127.0.0.1")
        app.run(host="127.0.0.1", port=port, debug=False)


def init_app_data():
    ensure_default_objects()
    ensure_indexes()


# Entry point for gunicorn on hosts like Render:
#   gunicorn -w 2 -b 0.0.0.0:$PORT app:app
# (the setup below runs at import so default objects and indexes exist).
init_app_data()


if __name__ == "__main__":
    # Hosted platforms (Render/Railway/Fly) set PORT and require binding 0.0.0.0.
    hosted_port = os.getenv("PORT")
    if hosted_port:
        app.run(host="0.0.0.0", port=int(hosted_port), debug=False)
    else:
        # debug=True enables the auto-reloader, which double-starts the server
        # on Windows. Keep it off unless explicitly requested.
        debug = os.getenv("FLASK_DEBUG", "0") == "1"
        port = int(os.getenv("FLASK_PORT", "5000"))
        host = os.getenv("FLASK_HOST", "")
        if debug or host:
            app.run(host=host or "127.0.0.1", port=port, debug=debug)
        else:
            run_dual_stack(port)
