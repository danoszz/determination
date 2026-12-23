"""Serve web/ locally with the same response headers Vercel will send (from web/vercel.json),
so the strict Content-Security-Policy can be tested before deploying.

    .venv/bin/python tools/serve.py            # http://127.0.0.1:8023
    .venv/bin/python tools/serve.py 9000       # another port
"""
import functools
import io
import http.server
import json
import re
import sys
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent / "web"
CONFIG = json.loads((WEB / "vercel.json").read_text())


def vercel_pattern(source):
    # Vercel sources like "/(.*)" or "/keep.html" -> a full-match regex on the path
    return re.compile("^" + source.replace(".", r"\.").replace(r"(\.*)", "(.*)") + "$")


REDIRECTS = {r["source"]: r["destination"] for r in CONFIG.get("redirects", [])}
RULES = [(vercel_pattern(rule["source"]), rule["headers"]) for rule in CONFIG.get("headers", [])]


class Handler(http.server.SimpleHTTPRequestHandler):
    def send_head(self):
        path, _, query = self.path.partition("?")
        if path in REDIRECTS:
            self.send_response(308)
            self.send_header("Location", REDIRECTS[path] + ("?" + query if query else ""))
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        # write this server's own address into the share-card tags, as web/build.sh does on Vercel
        path = self.translate_path(self.path)
        if Path(path).is_dir() and self.path.split("?")[0].endswith("/"):
            path = str(Path(path) / "index.html")
        if path.endswith(".html") and Path(path).is_file():
            body = Path(path).read_bytes().replace(b"%SITE%", f"http://{self.headers.get('Host', 'localhost')}".encode())
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            return io.BytesIO(body)
        return super().send_head()

    def end_headers(self):
        path = self.path.split("?", 1)[0].split("#", 1)[0]
        for pattern, headers in RULES:
            if pattern.match(path):
                for h in headers:
                    self.send_header(h["key"], h["value"])
        self.send_header("Cache-Control", "no-store")   # always fresh while developing
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8023
    handler = functools.partial(Handler, directory=str(WEB))
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), handler) as server:
        print(f"serving {WEB} with vercel.json headers on http://127.0.0.1:{port}")
        server.serve_forever()
