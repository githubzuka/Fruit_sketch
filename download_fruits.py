
import os
import requests
import numpy as np
from PIL import Image
from tqdm import tqdm

# ==========================================
# FRUITSKETCH DATASET CONFIGURATION
# ==========================================

FRUITS = [
    "apple",
    "banana",
    "blackberry",
    "blueberry",
    "grapes",
    "pear",
    "pineapple",
    "strawberry",
    "watermelon"
]

BASE_URL = (
    "https://storage.googleapis.com/"
    "quickdraw_dataset/full/numpy_bitmap/"
)

# Main dataset folder
OUTPUT_DIR = "FruitSketch_Dataset"

# Maximum images per fruit.
# Use None to convert every available drawing.
MAX_IMAGES_PER_FRUIT = 5000

# Image dimensions
IMAGE_SIZE = (28, 28)


# ==========================================
# CREATE MAIN DIRECTORY
# ==========================================

os.makedirs(OUTPUT_DIR, exist_ok=True)


# ==========================================
# DOWNLOAD NUMPY DATASET
# ==========================================

def download_dataset(fruit):

    filename = f"{fruit}.npy"
    url = BASE_URL + filename

    download_dir = os.path.join(OUTPUT_DIR, "_downloads")
    os.makedirs(download_dir, exist_ok=True)

    filepath = os.path.join(download_dir, filename)

    # Reuse existing downloaded file
    if os.path.exists(filepath):
        print(f"[INFO] Already downloaded: {fruit}")
        return filepath

    print(f"\n[DOWNLOAD] Downloading {fruit}...")

    try:
        response = requests.get(
            url,
            stream=True,
            timeout=120
        )

        response.raise_for_status()

        with open(filepath, "wb") as file:
            for chunk in response.iter_content(
                chunk_size=1024 * 1024
            ):
                if chunk:
                    file.write(chunk)

        print(f"[SUCCESS] Downloaded: {fruit}")

        return filepath

    except requests.exceptions.HTTPError as error:
        if response.status_code == 404:
            print(f"[SKIPPED] Category not found: {fruit}")
        else:
            print(f"[ERROR] Download failed: {error}")

    except requests.exceptions.RequestException as error:
        print(f"[ERROR] Network error for {fruit}: {error}")

    return None


# ==========================================
# CONVERT NUMPY DATASET TO PNG IMAGES
# ==========================================

def convert_to_png(fruit, npy_path):

    fruit_folder = os.path.join(
        OUTPUT_DIR,
        fruit.capitalize()
    )

    os.makedirs(fruit_folder, exist_ok=True)

    print(f"\n[CONVERT] Processing {fruit}...")

    try:
        # Load NumPy bitmap dataset
        drawings = np.load(
            npy_path,
            allow_pickle=False
        )

        if drawings.ndim != 2 or drawings.shape[1] != 784:
            raise ValueError(
                f"Unexpected dataset shape: {drawings.shape}"
            )

        total_images = len(drawings)

        if MAX_IMAGES_PER_FRUIT is not None:
            total_images = min(
                total_images,
                MAX_IMAGES_PER_FRUIT
            )

        saved_count = 0

        for index in tqdm(range(total_images)):

            image_path = os.path.join(
                fruit_folder,
                f"{fruit}_{index + 1:06d}.png"
            )

            # Skip images already converted
            if os.path.exists(image_path):
                saved_count += 1
                continue

            # Reshape flattened bitmap into 28x28
            image_array = drawings[index].reshape(
                IMAGE_SIZE
            ).astype(np.uint8)

            # Preserve original grayscale pixel values
            image = Image.fromarray(
                image_array,
                mode="L"
            )

            image.save(image_path, format="PNG")

            saved_count += 1

        print(
            f"[SUCCESS] {fruit}: "
            f"{saved_count} images available in folder"
        )

    except (OSError, ValueError, IndexError) as error:
        print(f"[ERROR] Conversion failed for {fruit}: {error}")


# ==========================================
# MAIN EXECUTION
# ==========================================

def main():

    print("=" * 55)
    print("       FRUITSKETCH DATASET DOWNLOADER")
    print("=" * 55)

    for fruit in FRUITS:

        print("\n" + "-" * 55)
        print(f"FRUIT CATEGORY: {fruit.upper()}")
        print("-" * 55)

        # Step 1: Download dataset
        npy_path = download_dataset(fruit)

        if npy_path is None:
            continue

        # Step 2: Convert dataset to PNG
        convert_to_png(fruit, npy_path)

    print("\n" + "=" * 55)
    print("FRUITSKETCH DATASET PROCESS COMPLETED!")
    print("=" * 55)

    print(f"\nDataset saved at: {OUTPUT_DIR}")


# ==========================================
# RUN PROGRAM
# ==========================================

if __name__ == "__main__":
    main()
