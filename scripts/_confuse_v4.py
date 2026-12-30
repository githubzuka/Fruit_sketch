"""Confusion matrix for the exported v4 model on its cleaned validation split."""
import json
import os
import sys

import numpy as np
import torch

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from train_fruit_cnn_v4 import CLASSES, FruitCNN, load_clean_data  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
meta = json.load(open(os.path.join(ROOT, "public", "model", "fruit_cnn.json")))
raw = np.fromfile(os.path.join(ROOT, "public", "model", "fruit_cnn.bin"), dtype="<f4")
model = FruitCNN()
state = model.state_dict()
for layer in meta["layers"]:
    n = layer["name"]
    w = raw[layer["weightOffset"]: layer["weightOffset"] + layer["weightLength"]].reshape(layer["weightShape"])
    b = raw[layer["biasOffset"]: layer["biasOffset"] + layer["biasLength"]]
    state[f"{n}.weight"] = torch.from_numpy(w.copy())
    state[f"{n}.bias"] = torch.from_numpy(b.copy())
model.load_state_dict(state)
model.eval()

_, _, x_val, y_val = load_clean_data()
preds = []
with torch.no_grad():
    for i in range(0, len(x_val), 512):
        preds.append(model(x_val[i:i + 512]).argmax(1))
preds = torch.cat(preds)
print("round-trip acc:", round(float((preds == y_val).float().mean()) * 100, 2))

k = len(CLASSES)
cm = np.zeros((k, k), dtype=int)
for t, p in zip(y_val.numpy(), preds.numpy()):
    cm[t, p] += 1
print("\nrow = true, col = predicted")
print("            " + " ".join(f"{c[:6]:>6s}" for c in CLASSES))
for i, c in enumerate(CLASSES):
    print(f"{c:12s}" + " ".join(f"{cm[i, j]:6d}" for j in range(k)))
print("\nworst confusions:")
pairs = [(cm[i, j], CLASSES[i], CLASSES[j]) for i in range(k) for j in range(k) if i != j]
for n, a, b in sorted(pairs, reverse=True)[:8]:
    print(f"  {a:12s} -> {b:12s} {n}")
