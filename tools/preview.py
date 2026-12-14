"""Loopback-only static preview with single byte-range requests for seeking."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import mimetypes
import re

PREFIX = "/holography/"
TYPES = {".webp": "image/webp", ".mp4": "video/mp4", ".srt": "text/plain; charset=utf-8",
         ".js": "application/javascript", ".ttf": "font/ttf", ".svg": "image/svg+xml"}


class StaticHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_file(True)

    def do_HEAD(self):
        self.send_file(False)

    def send_file(self, with_body):
        path = unquote(urlsplit(self.path).path)
        if path in ("/", PREFIX.rstrip("/")):
            self.send_response(302)
            self.send_header("Location", PREFIX)
            self.end_headers()
            return
        if not path.startswith(PREFIX):
            return self.send_error(404)
        if path.endswith("/"):
            path += "index.html"
        target = (self.server.root / (path[len(PREFIX):] or "index.html")).resolve()
        if self.server.root not in target.parents or not target.is_file() or target.name.startswith("."):
            return self.send_error(404)
        length = target.stat().st_size
        start, end = 0, length - 1
        requested = self.headers.get("Range", "")
        match = re.fullmatch(r"bytes=([0-9]{0,20})-([0-9]{0,20})", requested)
        if match:
            a, b = match.groups()
            if a:
                start = int(a)
                if b:
                    end = min(int(b), length - 1)
            elif b:
                start = max(length - int(b), 0)
            if start > end or start >= length:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{length}")
                self.end_headers()
                return
        self.send_response(206 if match else 200)
        if match:
            self.send_header("Content-Range", f"bytes {start}-{end}/{length}")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Type", TYPES.get(target.suffix, mimetypes.guess_type(str(target))[0]
                                                  or "application/octet-stream"))
        self.send_header("Content-Length", str(end-start+1))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if not with_body:
            return
        try:
            with target.open("rb") as f:
                f.seek(start)
                left = end - start + 1
                while left:
                    data = f.read(min(left, 256 * 1024))
                    if not data:
                        break
                    self.wfile.write(data)
                    left -= len(data)
        except (ConnectionError, TimeoutError):
            pass


def serve(folder, port):
    with ThreadingHTTPServer(("127.0.0.1", port), StaticHandler) as server:
        server.root = Path(folder).resolve()
        print(f"Open http://127.0.0.1:{server.server_port}{PREFIX}  •  Ctrl+C to stop", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
