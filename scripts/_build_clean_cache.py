"""Pre-compute the geometric label filter for the three berry classes once and
save the kept sample indices to disk (so training doesn't re-scan 400k bitmaps
every epoch).  Uses a fast numpy flood-fill; output: _clean_cache.npz.
"""
import os
import sys
import time

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from train_fruit_cnn_v4 import CLASSES, DOWNLOADS, keep_for_class, shape_features  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "FruitSketch_Dataset", "_clean_cache.npz")

t0 = time.time()
kept = {}
for cls in CLASSES:
    arr = np.load(os.path.join(DOWNLOADS, f"{cls}.npy"), mmap_mode="r")
    n = len(arr)
    if cls in ("grapes", "blackberry", "blueberry"):
        good = []
        for i in range(n):
            if keep_for_class(cls, shape_features(arr[i])):
                good.append(i)
        kept[cls] = np.array(good, dtype=np.int32)
        print(f"{cls:12s} kept {len(good):6d} / {n}", flush=True)
    else:
        kept[cls] = np.arange(n, dtype=np.int32)
        print(f"{cls:12s} kept {n:6d} (all)", flush=True)

np.savez(OUT, **kept)
print(f"saved {OUT} in {time.time()-t0:.0f}s")
