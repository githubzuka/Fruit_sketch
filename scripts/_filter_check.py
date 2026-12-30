"""Fast check of the tightened berry filter: how many samples each berry class
keeps and whether the kept sets look disjoint visually."""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from train_fruit_cnn_v4 import DOWNLOADS, keep_for_class, shape_features  # noqa: E402

for c in ["grapes", "blackberry", "blueberry"]:
    a = np.load(os.path.join(DOWNLOADS, f"{c}.npy"), mmap_mode="r")
    rng = np.random.default_rng(0)
    idx = rng.choice(len(a), 1500, replace=False)
    fc = [shape_features(a[i]) for i in idx]
    kept = [f for f in fc if keep_for_class(c, f)]
    cells = np.array([f["cells"] for f in kept]) if kept else np.array([0])
    print(f"{c:12s} keep={len(kept)/len(fc):.2f} cells kept p10/p50/p90 = "
          f"{np.percentile(cells,10):.0f}/{np.percentile(cells,50):.0f}/{np.percentile(cells,90):.0f}", flush=True)
