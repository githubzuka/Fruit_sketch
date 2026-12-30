"""Raw-socket login against the local API to see the exact Set-Cookie header."""
import json
import os
import socket

email = os.getenv("ADMIN_EMAIL", "")
password = os.getenv("ADMIN_PASSWORD", "")
if not email or not password:
    raise SystemExit("Set ADMIN_EMAIL and ADMIN_PASSWORD env vars before running.")

body = json.dumps({"email": email, "password": password}).encode("utf-8")
req = (
    b"POST /auth/login HTTP/1.1\r\n"
    b"Host: localhost:5000\r\n"
    b"Content-Type: application/json\r\n"
    b"Content-Length: " + str(len(body)).encode() + b"\r\n"
    b"Connection: close\r\n\r\n" + body
)
s = socket.create_connection(("127.0.0.1", 5000), timeout=5)
s.sendall(req)
data = b""
while True:
    chunk = s.recv(4096)
    if not chunk:
        break
    data += chunk
print(data.decode("utf-8", "replace"))
