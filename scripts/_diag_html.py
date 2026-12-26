import urllib.request

h = urllib.request.urlopen('http://127.0.0.1:5173/').read()
print('first 4 bytes:', h[:4])
s = h.decode('utf-8')
i = s.find('<script type="module">')
print(repr(s[max(0, i - 80):i + 40]))
print('count module scripts:', s.count('type="module"'))
print('doctype ok:', s.startswith('<!doctype html>'))
