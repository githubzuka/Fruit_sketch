import os
import sys

os.chdir(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "image_upload_project"))
sys.path.insert(0, ".")
import app as m  # noqa: E402

c = m.app.test_client()


@m.app.route("/__p3")
def __p3():
    from flask import session

    session["x"] = "1"
    return "ok"


r = c.get("/__p3", base_url="http://localhost:5000")
print("http  :", (r.headers.get("Set-Cookie") or "")[-70:])
r2 = c.get("/__p3", base_url="https://fruitsketch.app")
print("https :", (r2.headers.get("Set-Cookie") or "")[-70:])
