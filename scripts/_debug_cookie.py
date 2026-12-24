import socket

body = b'{"email":"admin@fruitsketch.com","password":"admin123"}'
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
