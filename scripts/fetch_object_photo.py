"""Fetch a real, colour reference photo for an arbitrary object name.

Uses Wikimedia Commons (keyless, CC-licensed) so that when a contributor types
a new object (e.g. "Kite", "Robot", "Pizza") we can extract a real image for it
instead of showing an emoji.

CLI:  python scripts/fetch_object_photo.py "red kite"
Prints the image URL on stdout (empty if nothing usable was found).
"""
import sys

import requests

HEADERS = {"User-Agent": "FruitSketch/1.0 (educational drawing app; object reference images)"}
API = "https://commons.wikimedia.org/w/api.php"
MAX_BYTES = 8 * 1024 * 1024


def _candidates(query: str):
    try:
        r = requests.get(
            API,
            params={
                "action": "query", "format": "json", "generator": "search",
                "gsrsearch": f"filetype:bitmap {query}", "gsrnamespace": 6, "gsrlimit": 12,
                "prop": "imageinfo", "iiprop": "url|size|mime", "iiurlwidth": 800,
            },
            headers=HEADERS,
            timeout=15,
        )
    except requests.RequestException:
        return []
    if r.status_code != 200:
        return []
    pages = r.json().get("query", {}).get("pages", {})
    out = []
    for p in pages.values():
        ii = (p.get("imageinfo") or [{}])[0]
        url = ii.get("thumburl") or ii.get("url")
        mime = (ii.get("mime") or "").lower()
        if not url or not mime.startswith("image/") or "svg" in mime:
            continue
        w, h = ii.get("width") or 0, ii.get("height") or 0
        if w and h and min(w, h) < 180:
            continue
        out.append(url)
    return out


def find_photo(name: str):
    """Return a downloadable real image URL for `name`, or None."""
    name = (name or "").strip()
    if not name:
        return None
    for query in (name, f"{name} photo", f"{name} object"):
        for url in _candidates(query):
            try:
                # GET (not HEAD): Wikimedia thumbnail URLs often reject HEAD.
                r = requests.get(url, headers=HEADERS, timeout=15, stream=True)
                ctype = (r.headers.get("content-type") or "").lower()
                ok = r.status_code == 200 and ctype.startswith("image/") and "svg" not in ctype
                r.close()
                if ok:
                    return url
            except Exception:  # noqa: BLE001
                continue
    return None


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(1)
    url = find_photo(" ".join(sys.argv[1:]))
    if url:
        print(url)
        sys.exit(0)
    sys.exit(2)
