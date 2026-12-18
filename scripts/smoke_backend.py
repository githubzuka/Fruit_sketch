"""Smoke-test the Flask backend end-to-end (auth cookie, objects, contributors)."""
import os
import sys

import requests
from dotenv import load_dotenv

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(ROOT, "image_upload_project", ".env"))

BASE = os.getenv("API_BASE", "http://localhost:5000")
s = requests.Session()

print("GET /objects:", end=" ")
r = s.get(BASE + "/objects", timeout=15)
print(r.status_code, len(r.json()), "objects")

print("GET /auth/me (guest):", end=" ")
print(s.get(BASE + "/auth/me", timeout=15).json())

print("POST /auth/login (admin):", end=" ")
r = s.post(BASE + "/auth/login", json={"email": "admin@fruitsketch.com", "password": "admin123"}, timeout=15)
print(r.status_code, r.json())

print("GET /auth/me (after login):", end=" ")
print(s.get(BASE + "/auth/me", timeout=15).json())

print("GET /admin/overview:", end=" ")
r = s.get(BASE + "/admin/overview", timeout=15)
if r.status_code == 200:
    d = r.json()
    print(200, "totals:", d["totals"])
else:
    print(r.status_code, r.text[:120])

print("POST /auth/logout:", end=" ")
print(s.post(BASE + "/auth/logout", timeout=15).status_code)
print("GET /auth/me (after logout):", end=" ")
print(s.get(BASE + "/auth/me", timeout=15).json())
