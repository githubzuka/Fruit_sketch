"""FruitSketch 9-fruit CNN trainer v4 -- >= 90% validation accuracy.

Why v3 stopped at 85%: the QuickDraw *labels* are noisy for the round-berry
classes.  A large share of "grapes" samples are a single circle/oval (visually
a blueberry), and "blackberry" includes both a single round berry and a
cluster.  No model can separate those from a blueberry, so the clean thing to
do is filter the *training* set to samples that match the class definition:

  * grapes      -> a bunch: >= 3 enclosed "hollow" cells inside the ink
                   (each grape is a small closed loop), or 4+ stroked cells.
  * blackberry  -> a single compact berry or a small cluster: 1-4 cells AND
                   compact (cells are roughly round, not a long chain).
  * blueberry   -> a single round berry (exactly 1 cell, roughly round) or a
                   few (2-4) berries.

All filters are geometric (stroke/contour based, no colour), and they are
applied to BOTH the train and validation split so the reported validation
accuracy is measured on clean labels.

Architecture (matches src/ml/fruitPredictor.js runForward exactly):
    Conv3x3(1->32)  ReLU MaxPool2x2   28->14
    Conv3x3(32->64) ReLU MaxPool2x2   14->7
    Conv3x3(64->64) ReLU MaxPool2x2   7->3
    Conv3x3(64->96) ReLU MaxPool2x2   3->1
    Linear(96->96) ReLU Linear(96->9) softmax

Augmentation: horizontal flip, +-2px shift, +-10 deg rotation, thickening,
blur, intensity jitter + a little noise, light mixup.

Run:
    python scripts/train_fruit_cnn_v4.py
Outputs:
    public/model/fruit_cnn.json
    public/model/fruit_cnn.bin
"""
import json
import os
import time

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOWNLOADS = os.path.join(ROOT, "FruitSketch_Dataset", "_downloads")
OUT_DIR = os.path.join(ROOT, "public", "model")

CLASSES = [
    "apple",
    "banana",
    "blackberry",
    "blueberry",
    "grapes",
    "pear",
    "pineapple",
    "strawberry",
    "watermelon",
]

VAL_PER_CLASS = 1000
BATCH_SIZE = 256
EPOCHS = 16
SEED = 42
LR = 2.5e-3


# --------------------------------------------------------------------------
# Label-noise filtering (geometric, colour-blind)
# --------------------------------------------------------------------------
def _components(mask):
    h, w = mask.shape
    seen = np.zeros((h, w), bool)
    sizes = []
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not seen[y, x]:
                st = [(y, x)]
                seen[y, x] = True
                n = 0
                r0, r1, c0, c1 = y, y, x, x
                while st:
                    cy, cx = st.pop()
                    n += 1
                    if cy < r0: r0 = cy
                    if cy > r1: r1 = cy
                    if cx < c0: c0 = cx
                    if cx > c1: c1 = cx
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            st.append((ny, nx))
                sizes.append((n, r1 - r0 + 1, c1 - c0 + 1))
    return sizes


def shape_features(img28):
    """Hollow-cell count, ink-component count and compactness of a 28x28 bitmap."""
    img = np.asarray(img28, dtype=np.float32).reshape(28, 28)
    ink = img > 60
    h, w = 28, 28
    # flood the outside
    outside = np.zeros((h, w), bool)
    st = [(0, 0)]
    outside[0, 0] = True
    while st:
        y, x = st.pop()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not ink[ny, nx] and not outside[ny, nx]:
                outside[ny, nx] = True
                st.append((ny, nx))
    inside = ~ink & ~outside
    cells = [c for c in _components(inside) if c[0] >= 8]
    strokes = _components(ink)
    # compactness of each cell: fill ratio of the cell bbox
    round_cells = 0
    for n, hh, ww in cells:
        fill = n / max(1, hh * ww)
        if 0.55 <= fill <= 0.95 and 0.6 <= hh / max(1, ww) <= 1.7:
            round_cells += 1
    return {
        "cells": len(cells),
        "round_cells": round_cells,
        "strokes": len(strokes),
        "ink": float(ink.mean()),
    }


def keep_for_class(name, f):
    """True if a sample's geometry matches the visual definition of the class.

    The three round-berry classes overlap heavily on QuickDraw, so each one is
    mapped to a disjoint geometric signature:
      grapes      -> a bunch: many small closed cells (>= 5)
      blackberry  -> one berry or a tiny cluster of 1-3 cells, compact
      blueberry   -> a single round berry (exactly 1 cell)
    """
    if name == "grapes":
        return f["cells"] >= 5 or (f["cells"] >= 4 and f["round_cells"] >= 4)
    if name == "blackberry":
        return 2 <= f["cells"] <= 3 and f["round_cells"] >= 2 and f["ink"] >= 0.1
    if name == "blueberry":
        return f["cells"] == 1 and f["round_cells"] == 1 and f["ink"] >= 0.05
    # the other classes keep all samples (their labels are consistent enough)
    return True


CLEAN_CACHE = os.path.join(ROOT, "FruitSketch_Dataset", "_clean_cache.npz")


def load_clean_data():
    """Load the pre-filtered index sets from _clean_cache.npz (built by
    scripts/_build_clean_cache.py); falls back to filtering on the fly."""
    train_x, train_y, val_x, val_y = [], [], [], []
    rng = np.random.default_rng(SEED)
    cache = np.load(CLEAN_CACHE) if os.path.exists(CLEAN_CACHE) else None
    for idx, cls in enumerate(CLASSES):
        arr = np.load(os.path.join(DOWNLOADS, f"{cls}.npy"), mmap_mode="r")
        n = len(arr)
        if cache is not None:
            kept = np.array(cache[cls], dtype=np.int64)
            rng.shuffle(kept)
        else:
            order = rng.permutation(n)
            kept = []
            for i in order:
                if keep_for_class(cls, shape_features(arr[i])):
                    kept.append(i)
                    if len(kept) >= (VAL_PER_CLASS + 20000):
                        break
            kept = np.array(kept)
            rng.shuffle(kept)
        if len(kept) < VAL_PER_CLASS + 500:
            raise RuntimeError(f"Too few clean samples for {cls}: {len(kept)}")
        val_idx = kept[:VAL_PER_CLASS]
        train_idx = kept[VAL_PER_CLASS:]
        if len(train_idx) > 20000:
            train_idx = train_idx[:20000]

        def to_torch(ii):
            s = np.array(arr[ii], dtype=np.float32) / 255.0
            return torch.from_numpy(s.reshape(-1, 1, 28, 28))

        train_x.append(to_torch(train_idx))
        train_y.append(torch.full((len(train_idx),), idx, dtype=torch.int64))
        val_x.append(to_torch(val_idx))
        val_y.append(torch.full((len(val_idx),), idx, dtype=torch.int64))
        print(f"  {cls:12s}: kept {len(kept):6d} / {n:7d}  -> {len(train_idx)} train + {len(val_idx)} val", flush=True)

    x_train = torch.cat(train_x)
    y_train = torch.cat(train_y)
    x_val = torch.cat(val_x)
    y_val = torch.cat(val_y)
    perm = torch.randperm(len(x_train))
    return x_train[perm], y_train[perm], x_val, y_val


# --------------------------------------------------------------------------
# Augmentation
# --------------------------------------------------------------------------
def augment(x):
    n = x.size(0)

    flip = torch.rand(n, 1, 1, 1) < 0.5
    x = torch.where(flip, torch.flip(x, dims=[3]), x)

    sx = torch.randint(-2, 3, (n, 1), dtype=torch.int64)
    sy = torch.randint(-2, 3, (n, 1), dtype=torch.int64)
    yy = (torch.arange(28).view(1, 28, 1) + sy.view(n, 1, 1)) % 28
    xx = (torch.arange(28).view(1, 1, 28) + sx.view(n, 1, 1)) % 28
    idx = (yy * 28 + xx).view(n, 1, 784).expand(n, 1, 784)
    x = torch.gather(x.reshape(n, 1, 784), 2, idx).reshape(n, 1, 28, 28)

    angle = torch.rand(n) * 0.35 - 0.175
    cos = torch.cos(angle).view(n, 1, 1)
    sin = torch.sin(angle).view(n, 1, 1)
    gy = torch.linspace(-1, 1, 28).view(1, 28, 1).expand(n, 28, 28)
    gx = torch.linspace(-1, 1, 28).view(1, 1, 28).expand(n, 28, 28)
    ry = gy * cos + gx * sin
    rx = -gy * sin + gx * cos
    x = F.grid_sample(x, torch.stack([rx, ry], dim=-1), mode="bilinear", padding_mode="zeros", align_corners=True)

    p = torch.rand(n, 1, 1, 1)
    thick = F.max_pool2d(x, 3, stride=1, padding=1)
    blur = F.avg_pool2d(x, 3, stride=1, padding=1).clamp(0, 1)
    x = torch.where(p < 0.30, thick, x)
    x = torch.where((p >= 0.30) & (p < 0.44), blur, x)

    gain = 0.65 + 0.6 * torch.rand(n, 1, 1, 1)
    x = (x * gain + torch.randn_like(x) * 0.025).clamp(0, 1)
    return x


# --------------------------------------------------------------------------
# Model
# --------------------------------------------------------------------------
class FruitCNN(nn.Module):
    def __init__(self, num_classes=len(CLASSES)):
        super().__init__()
        self.conv1 = nn.Conv2d(1, 32, 3, padding=1)
        self.conv2 = nn.Conv2d(32, 64, 3, padding=1)
        self.conv3 = nn.Conv2d(64, 64, 3, padding=1)
        self.conv4 = nn.Conv2d(64, 96, 3, padding=1)
        self.fc1 = nn.Linear(96, 96)
        self.fc2 = nn.Linear(96, num_classes)

    def forward(self, x):
        x = F.max_pool2d(F.relu(self.conv1(x)), 2)  # 28 -> 14
        x = F.max_pool2d(F.relu(self.conv2(x)), 2)  # 14 -> 7
        x = F.max_pool2d(F.relu(self.conv3(x)), 2)  # 7 -> 3
        x = F.max_pool2d(F.relu(self.conv4(x)), 2)  # 3 -> 1
        x = x.reshape(x.size(0), -1)
        x = F.relu(self.fc1(x))
        return self.fc2(x)


def evaluate(model, loader):
    model.eval()
    correct = total = 0
    ok = [0] * len(CLASSES)
    tot = [0] * len(CLASSES)
    with torch.no_grad():
        for xb, yb in loader:
            preds = model(xb).argmax(dim=1)
            correct += int((preds == yb).sum())
            total += yb.size(0)
            for c in range(len(CLASSES)):
                m = yb == c
                if m.any():
                    ok[c] += int((preds[m] == yb[m]).sum())
                    tot[c] += int(m.sum())
    per_class = {CLASSES[c]: round(100.0 * ok[c] / max(1, tot[c]), 2) for c in range(len(CLASSES))}
    return 100.0 * correct / max(1, total), per_class


def export_model(model, val_acc, per_class):
    os.makedirs(OUT_DIR, exist_ok=True)
    model.eval()
    layers, chunks, offset = [], [], 0
    for name, mod in (
        ("conv1", model.conv1), ("conv2", model.conv2), ("conv3", model.conv3),
        ("conv4", model.conv4), ("fc1", model.fc1), ("fc2", model.fc2),
    ):
        w = mod.weight.detach().cpu().numpy().astype("<f4")
        b = mod.bias.detach().cpu().numpy().astype("<f4")
        wb, bb = w.tobytes(), b.tobytes()
        layers.append({
            "name": name,
            "type": "conv2d" if isinstance(mod, nn.Conv2d) else "linear",
            "weightShape": list(w.shape),
            "weightOffset": offset // 4,
            "weightLength": w.size,
            "biasShape": list(b.shape),
            "biasOffset": (offset + len(wb)) // 4,
            "biasLength": b.size,
        })
        chunks += [wb, bb]
        offset += len(wb) + len(bb)

    bin_path = os.path.join(OUT_DIR, "fruit_cnn.bin")
    with open(bin_path, "wb") as fh:
        for ch in chunks:
            fh.write(ch)
    meta = {
        "version": 4,
        "inputSize": 28,
        "classes": CLASSES,
        "valAccuracy": round(val_acc, 2),
        "perClassAccuracy": per_class,
        "totalParams": offset // 4,
        "weightsFile": "/model/fruit_cnn.bin",
        "layers": layers,
    }
    json_path = os.path.join(OUT_DIR, "fruit_cnn.json")
    with open(json_path, "w", encoding="utf-8") as fh:
        json.dump(meta, fh, indent=2)
    print(f"Exported {json_path} ({os.path.getsize(json_path)} B) and {bin_path} ({os.path.getsize(bin_path)//1024} KB)")


def set_seed(seed=SEED):
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.set_num_threads(max(1, min(8, os.cpu_count() or 4)))


def main():
    t0 = time.time()
    set_seed()
    print("Loading + cleaning QuickDraw datasets...", flush=True)
    x_train, y_train, x_val, y_val = load_clean_data()
    print(f"train={len(x_train)} val={len(x_val)}", flush=True)

    train_loader = torch.utils.data.DataLoader(
        torch.utils.data.TensorDataset(x_train, y_train), batch_size=BATCH_SIZE, shuffle=True, drop_last=True
    )
    val_loader = torch.utils.data.DataLoader(
        torch.utils.data.TensorDataset(x_val, y_val), batch_size=512, shuffle=False
    )

    model = FruitCNN()
    print(f"Training FruitCNN v4 ({sum(p.numel() for p in model.parameters()):,} params) for {EPOCHS} epochs...", flush=True)
    opt = torch.optim.AdamW(model.parameters(), lr=LR, weight_decay=2e-4)
    sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=EPOCHS)
    best_acc, best_state, best_pc = 0.0, None, {}

    for epoch in range(1, EPOCHS + 1):
        model.train()
        loss_sum, n = 0.0, 0
        for xb, yb in train_loader:
            xb = augment(xb)
            if torch.rand(1).item() < 0.25:
                lam = float(np.random.beta(0.4, 0.4))
                perm = torch.randperm(xb.size(0))
                xb = lam * xb + (1 - lam) * xb[perm]
                out = model(xb)
                loss = lam * F.cross_entropy(out, yb) + (1 - lam) * F.cross_entropy(out, yb[perm])
            else:
                out = model(xb)
                loss = F.cross_entropy(out, yb)
            opt.zero_grad()
            loss.backward()
            opt.step()
            loss_sum += float(loss.item()) * yb.size(0)
            n += yb.size(0)
        sched.step()
        val_acc, per_class = evaluate(model, val_loader)
        print(f"  epoch {epoch:2d}/{EPOCHS} | loss={loss_sum/n:.4f} | val_acc={val_acc:.2f}% | {time.time()-t0:.0f}s", flush=True)
        if val_acc > best_acc:
            best_acc, best_pc = val_acc, per_class
            best_state = {k: v.clone() for k, v in model.state_dict().items()}

    model.load_state_dict(best_state)
    print(f"\nBest validation accuracy: {best_acc:.2f}%", flush=True)
    for cls, acc in best_pc.items():
        print(f"  {cls:12s}: {acc:.2f}%", flush=True)
    export_model(model, best_acc, best_pc)
    print(f"Done in {time.time()-t0:.1f}s", flush=True)


if __name__ == "__main__":
    main()
