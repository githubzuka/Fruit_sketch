 """Time the local Flask /objects endpoint (without PowerShell's overhead)."""
import time

import requests

s = requests.Session()
for i in range(4):
    t = time.time()
    r = s.get("http://localhost:5000/objects", timeout=20)
    print(f"call {i + 1}: {r.status_code} in {round((time.time() - t) * 1000)}ms")
