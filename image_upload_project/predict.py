"""Fruit sketch recognition: POST /predict with an "image" PNG of the canvas."""
import json
import os

from flask import Blueprint, jsonify, request

HERE = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(HERE, "class_name.json")) as f:
    CLASS_NAMES = json.load(f)

predict_bp = Blueprint("predict", __name__)

_model = None


def load_model():
    """Loaded on first use, so an AI install problem can't stop the whole site."""
    global _model, np, Image, ImageFilter
    if _model is None:
        import numpy as np
        import onnxruntime as ort
        from PIL import Image, ImageFilter

        _model = ort.InferenceSession(
            os.path.join(HERE, "fruitsketch.onnx"), providers=["CPUExecutionProvider"]
        )
    return _model


def preprocess(file):
    """Turn the canvas PNG into what the model was trained on (Quick Draw style)."""
    load_model()  # also imports the image libraries
    image = Image.open(file)
    if image.width * image.height > 16_000_000:
        raise ValueError("Image too large")
    # The canvas is transparent, so alpha = where the child drew (any colour).
    ink = image.convert("RGBA").getchannel("A")
    box = ink.point(lambda a: 255 if a > 20 else 0).getbbox()
    if box is None:
        return None

    # Crop to the drawing and centre it on a square.
    ink = ink.crop(box)
    side = max(ink.size)
    square = Image.new("L", (side, side), 0)
    square.paste(ink, ((side - ink.width) // 2, (side - ink.height) // 2))

    # Thicken only thin lines, so they survive shrinking to 28x28.
    square = square.resize((260, 260), Image.LANCZOS)
    mask = square.point(lambda v: 255 if v > 60 else 0)
    inner = np.asarray(mask.filter(ImageFilter.MinFilter(3))) > 0
    drawn = np.asarray(mask) > 0
    line_width = 2 * drawn.sum() / max((drawn & ~inner).sum(), 1)
    extra = int(round(12 - line_width))
    if extra >= 2:
        square = square.filter(ImageFilter.MaxFilter(extra | 1))
    small = Image.new("L", (28, 28), 0)
    small.paste(square.resize((26, 26), Image.BOX), (1, 1))

    pixels = np.asarray(small, dtype=np.float32)
    pixels *= 255.0 / max(pixels.max(), 1.0)  # white lines on black

    big = Image.fromarray(pixels.astype(np.uint8)).resize((128, 128), Image.BILINEAR)
    # Values stay 0-255: the model has its own Rescaling layer.
    array = np.asarray(big, dtype=np.float32)
    return np.repeat(array[None, :, :, None], 3, axis=3)


@predict_bp.route("/predict/health")
def health():
    try:
        load_model()
    except Exception as exc:  # noqa: BLE001 - report any install problem
        return jsonify({"ai": "broken", "error": str(exc)}), 503
    return jsonify({"ai": "ready"})


@predict_bp.route("/predict", methods=["POST"])
def predict():
    file = request.files.get("image")
    if not file:
        return jsonify({"error": "No drawing received"}), 400

    try:
        model = load_model()
    except Exception as exc:  # noqa: BLE001
        return jsonify({"error": f"The AI could not start: {exc}"}), 503

    try:
        batch = preprocess(file)
    except (OSError, ValueError, Image.DecompressionBombError):
        return jsonify({"error": "Could not read that image"}), 400
    if batch is None:
        return jsonify({"error": "The canvas is empty"}), 400

    scores = model.run(None, {"image": batch})[0][0]
    top = [
        {"fruit": CLASS_NAMES[i], "confidence": round(float(scores[i]), 4)}
        for i in scores.argsort()[::-1][:3]
    ]
    return jsonify({"prediction": top[0]["fruit"], "confidence": top[0]["confidence"], "top": top,
                    "scores": {name: round(float(s), 4) for name, s in zip(CLASS_NAMES, scores)}})
