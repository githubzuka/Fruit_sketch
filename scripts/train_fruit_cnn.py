"""Train a compact 9-fruit CNN on FruitSketch_Dataset/_downloads/*.npy
and export weights for zero-dependency browser inference (colored & non-colored).

Matches the 9 fruit classes from src/assets/train.py:
  apple, banana, blackberry, blueberry, grapes, pear, pineapple, strawberry, watermelon

Outputs:
  public/model/fruit_cnn.json  (architecture, class names, accuracy metrics)
  public/model/fruit_cnn.bin   (little-endian float32 layer weights & biases)

Run with global Python (which has torch + numpy):
  python scripts/train_fruit_cnn.py
"""
import json
import os
import struct
import time

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader, TensorDataset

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

TRAIN_PER_CLASS = 4500
VAL_PER_CLASS = 600
BATCH_SIZE = 256
EPOCHS = 10
SEED = 42


def set_seed(seed: int = SEED) -> None:
    np.random.seed(seed)
    torch.manual_seed(seed)


def load_data():
    train_x, train_y = [], []
    val_x, val_y = [], []
    rng = np.random.default_rng(SEED)

    for idx, cls in enumerate(CLASSES):
        path = os.path.join(DOWNLOADS, f"{cls}.npy")
        if not os.path.exists(path):
            raise FileNotFoundError(f"Missing dataset file: {path}")
        arr = np.load(path, mmap_mode="r")
        total_needed = TRAIN_PER_CLASS + VAL_PER_CLASS
        chosen = rng.choice(len(arr), size=total_needed, replace=False)
        samples = np.array(arr[chosen], dtype=np.float32) / 255.0
        samples = samples.reshape(-1, 1, 28, 28)

        train_x.append(samples[:TRAIN_PER_CLASS])
        train_y.append(np.full(TRAIN_PER_CLASS, idx, dtype=np.int64))
        val_x.append(samples[TRAIN_PER_CLASS:])
        val_y.append(np.full(VAL_PER_CLASS, idx, dtype=np.int64))
        print(f"  loaded {cls:12s}: {TRAIN_PER_CLASS} train + {VAL_PER_CLASS} val (from {len(arr)} total)")

    x_train = np.concatenate(train_x, axis=0)
    y_train = np.concatenate(train_y, axis=0)
    x_val = np.concatenate(val_x, axis=0)
    y_val = np.concatenate(val_y, axis=0)

    # Shuffle train set
    perm = rng.permutation(len(x_train))
    return (
        torch.from_numpy(x_train[perm]),
        torch.from_numpy(y_train[perm]),
        torch.from_numpy(x_val),
        torch.from_numpy(y_val),
    )


def augment_batch(x: torch.Tensor) -> torch.Tensor:
    """Fast GPU/CPU batch augmentation so the CNN handles messy hand drawings
    AND thicker/filled colorful strokes drawn with brush or marker tools."""
    # Random horizontal flip (50%)
    flip_mask = torch.rand(x.size(0), 1, 1, 1) < 0.5
    x = torch.where(flip_mask, torch.flip(x, dims=[3]), x)

    # Random small shifts (-2..+2 px)
    shift_x = int(torch.randint(-2, 3, (1,)).item())
    shift_y = int(torch.randint(-2, 3, (1,)).item())
    if shift_x != 0 or shift_y != 0:
        x = torch.roll(x, shifts=(shift_y, shift_x), dims=(2, 3))

    # Random stroke thickening (dilation) on ~35% of batches to match brush/marker/colored fills
    p = torch.rand(1).item()
    if p < 0.30:
        x = F.max_pool2d(x, kernel_size=3, stride=1, padding=1)
    elif p < 0.45:
        # Light average blur simulating softer anti-aliased photos/colored scans
        x = F.avg_pool2d(x, kernel_size=3, stride=1, padding=1) * 1.15
        x = x.clamp(0.0, 1.0)

    # Mild intensity scaling so faint pencil or bright pastel colors still match
    gain = 0.75 + 0.45 * torch.rand(x.size(0), 1, 1, 1)
    x = (x * gain).clamp(0.0, 1.0)
    return x


class FruitCNN(nn.Module):
    def __init__(self, num_classes: int = len(CLASSES)):
        super().__init__()
        self.conv1 = nn.Conv2d(1, 16, kernel_size=3, padding=1)
        self.conv2 = nn.Conv2d(16, 32, kernel_size=3, padding=1)
        self.conv3 = nn.Conv2d(32, 32, kernel_size=3, padding=1)
        self.dropout = nn.Dropout(0.25)
        self.fc1 = nn.Linear(32 * 3 * 3, 64)
        self.fc2 = nn.Linear(64, num_classes)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = F.max_pool2d(F.relu(self.conv1(x)), 2)   # 28 -> 14
        x = F.max_pool2d(F.relu(self.conv2(x)), 2)   # 14 -> 7
        x = F.max_pool2d(F.relu(self.conv3(x)), 2)   # 7 -> 3
        x = x.reshape(x.size(0), -1)                 # 288
        x = F.relu(self.fc1(x))
        x = self.dropout(x)
        return self.fc2(x)


def evaluate(model: nn.Module, loader: DataLoader) -> tuple[float, dict]:
    model.eval()
    correct = 0
    total = 0
    per_class_ok = [0] * len(CLASSES)
    per_class_tot = [0] * len(CLASSES)
    with torch.no_grad():
        for xb, yb in loader:
            preds = model(xb).argmax(dim=1)
            correct += int((preds == yb).sum().item())
            total += yb.size(0)
            for c in range(len(CLASSES)):
                mask = yb == c
                if mask.any():
                    per_class_ok[c] += int((preds[mask] == yb[mask]).sum().item())
                    per_class_tot[c] += int(mask.sum().item())
    per_class = {
        CLASSES[c]: round(100.0 * per_class_ok[c] / max(1, per_class_tot[c]), 2)
        for c in range(len(CLASSES))
    }
    return 100.0 * correct / max(1, total), per_class


def export_model(model: nn.Module, val_acc: float, per_class: dict) -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    model.eval()

    layers_meta = []
    chunks = []
    offset_bytes = 0

    for name, module in (
        ("conv1", model.conv1),
        ("conv2", model.conv2),
        ("conv3", model.conv3),
        ("fc1", model.fc1),
        ("fc2", model.fc2),
    ):
        w = module.weight.detach().cpu().numpy().astype("<f4")
        b = module.bias.detach().cpu().numpy().astype("<f4")
        wb = w.tobytes()
        bb = b.tobytes()
        layers_meta.append({
            "name": name,
            "type": "conv2d" if isinstance(module, nn.Conv2d) else "linear",
            "weightShape": list(w.shape),
            "weightOffset": offset_bytes // 4,
            "weightLength": w.size,
            "biasShape": list(b.shape),
            "biasOffset": (offset_bytes + len(wb)) // 4,
            "biasLength": b.size,
        })
        chunks.append(wb)
        chunks.append(bb)
        offset_bytes += len(wb) + len(bb)

    bin_path = os.path.join(OUT_DIR, "fruit_cnn.bin")
    with open(bin_path, "wb") as fh:
        for ch in chunks:
            fh.write(ch)

    meta = {
        "version": 1,
        "inputSize": 28,
        "classes": CLASSES,
        "valAccuracy": round(val_acc, 2),
        "perClassAccuracy": per_class,
        "totalParams": offset_bytes // 4,
        "weightsFile": "/model/fruit_cnn.bin",
        "layers": layers_meta,
    }
    json_path = os.path.join(OUT_DIR, "fruit_cnn.json")
    with open(json_path, "w", encoding="utf-8") as fh:
        json.dump(meta, fh, indent=2)

    print(f"\nExported model:")
    print(f"  {json_path} ({os.path.getsize(json_path)} bytes)")
    print(f"  {bin_path} ({os.path.getsize(bin_path) // 1024} KB)")


def main() -> None:
    t0 = time.time()
    set_seed(SEED)
    print("Loading QuickDraw fruit datasets...")
    x_train, y_train, x_val, y_val = load_data()

    train_loader = DataLoader(TensorDataset(x_train, y_train), batch_size=BATCH_SIZE, shuffle=True)
    val_loader = DataLoader(TensorDataset(x_val, y_val), batch_size=512, shuffle=False)

    model = FruitCNN(len(CLASSES))
    optimizer = torch.optim.Adam(model.parameters(), lr=1.8e-3)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=EPOCHS)

    best_acc = 0.0
    best_state = None
    best_per_class = {}

    print(f"\nTraining FruitCNN ({sum(p.numel() for p in model.parameters()):,} params) for {EPOCHS} epochs...")
    for epoch in range(1, EPOCHS + 1):
        model.train()
        running_loss = 0.0
        for xb, yb in train_loader:
            xb_aug = augment_batch(xb)
            optimizer.zero_grad()
            logits = model(xb_aug)
            loss = F.cross_entropy(logits, yb)
            loss.backward()
            optimizer.step()
            running_loss += float(loss.item()) * yb.size(0)
        scheduler.step()
        avg_loss = running_loss / len(x_train)
        val_acc, per_class = evaluate(model, val_loader)
        print(f"  Epoch {epoch:2d}/{EPOCHS} | loss={avg_loss:.4f} | val_acc={val_acc:.2f}% | elapsed={time.time()-t0:.1f}s")
        if val_acc > best_acc:
            best_acc = val_acc
            best_per_class = per_class
            best_state = {k: v.clone() for k, v in model.state_dict().items()}

    model.load_state_dict(best_state)
    print(f"\nBest validation accuracy: {best_acc:.2f}%")
    for cls, acc in best_per_class.items():
        print(f"  {cls:12s}: {acc:.2f}%")

    export_model(model, best_acc, best_per_class)
    print(f"Done in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
