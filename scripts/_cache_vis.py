"""Visual check of the kept samples in _clean_cache.npz for the berry classes."""
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "FruitSketch_Dataset", "_downloads")
cache = np.load(os.path.join(ROOT, "FruitSketch_Dataset", "_clean_cache.npz"))

rows = []
for cls in ["grapes", "blackberry", "blueberry"]:
    arr = np.load(os.path.join(D, f"{cls}.npy"), mmap_mode="r")
    idx = cache[cls][:12]
    rows.append(np.concatenate([arr[i].reshape(28, 28) for i in idx], axis=1))
img = np.concatenate(rows, axis=0)
Image.fromarray(img.astype("uint8")).resize((28 * 12 * 3, 28 * 3 * 3), Image.NEAREST).save(
    os.path.join(ROOT, "qa-tmp-kept.png")
)
print("saved qa-tmp-kept.png (rows: grapes, blackberry, blueberry)")
