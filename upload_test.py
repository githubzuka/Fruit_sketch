"""End-to-end test of the /drawings endpoint with valid Cloudinary creds."""
import io, requests
png = io.BytesIO(bytes.fromhex(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489"
    "0000000d4944415478da63f8ffff3f0005fe02fea735c0d40000000049454e44ae426082"
))
r = requests.post("http://127.0.0.1:5000/drawings",
                  data={"object": "ice-cream", "contributor": "TestUser"},
                  files={"image": ("sketch.png", png, "image/png")}, timeout=30)
print(r.status_code, r.text[:300])
r = requests.get("http://127.0.0.1:5000/contributors", timeout=15)
print(r.status_code, r.text[:200])
