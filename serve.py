"""Runs the anatomy mirror on this computer only. Needs Python 3.8 or newer, nothing else.

    python3 serve.py --open            open the mirror
    python3 serve.py --open --atlas    open the atlas
    python3 serve.py --port 9000       use a port of your choice

It serves the files in site/ to this computer and nothing outside that folder.
"""
import argparse, contextlib, hashlib, sys, webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent / "site"
MIRROR = "mirror/?lang=ar&layer=dual&v=3&half=right"
# Tells a second start of this same folder apart from another app on the port.
WHO = "/__anatomy-mirror"
ID = hashlib.sha256(str(ROOT).encode()).hexdigest()[:16].encode()


class Local(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
                      ".css": "text/css; charset=utf-8", ".json": "application/json",
                      ".svg": "image/svg+xml", ".bin": "application/octet-stream",
                      ".gzdata": "application/octet-stream", ".woff2": "font/woff2"}

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Permissions-Policy", "camera=(self), microphone=(self), geolocation=()")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)

    def log_message(self, *a):
        pass

    def local(self):
        # Refuse requests that reach this server under another site's name.
        if self.headers.get("Host", "").rsplit(":", 1)[0] in {"127.0.0.1", "localhost"}:
            return True
        self.send_error(403)
        return False

    def do_GET(self):
        if not self.local():
            return
        if self.path == WHO:
            self.send_response(200)
            self.send_header("Content-Type", "text/plain")
            self.send_header("Content-Length", str(len(ID)))
            self.end_headers()
            self.wfile.write(ID)
            return
        super().do_GET()

    def do_HEAD(self):
        if self.local():
            super().do_HEAD()


class Server(ThreadingHTTPServer):
    daemon_threads = True
    # On Windows this option would let two programs share one port.
    allow_reuse_address = sys.platform != "win32"

    def handle_error(self, *args):
        if not isinstance(sys.exc_info()[1], (BrokenPipeError, ConnectionResetError, ConnectionAbortedError)):
            super().handle_error(*args)


def main():
    ap = argparse.ArgumentParser(description="Run the anatomy mirror on this computer.")
    ap.add_argument("--open", action="store_true", help="open it in your browser")
    ap.add_argument("--atlas", action="store_true", help="start on the atlas instead of the mirror")
    ap.add_argument("--port", type=int, help="use this port (default: the first one available from 8818)")
    args = ap.parse_args()
    if not (ROOT / "mirror" / "index.html").is_file():
        sys.exit("The site folder is missing. Extract the whole ZIP first, then run this again.")

    def show(port):
        url = f"http://127.0.0.1:{port}/" + ("" if args.atlas else MIRROR)
        print("\n  Anatomy mirror:  " + url, flush=True)
        if args.open:
            webbrowser.open(url)

    server = why = None
    for port in [args.port] if args.port else range(8818, 8838):
        try:
            server = Server(("127.0.0.1", port), Local)
            break
        except OSError as e:
            why = e
            with contextlib.suppress(Exception):
                if urlopen(f"http://127.0.0.1:{port}{WHO}", timeout=.5).read(64) == ID:
                    show(port)
                    print("  It was already running.")
                    return
    if not server:
        sys.exit(f"Could not start ({why}). Try another port:  python3 serve.py --open --port 9000")
    show(port)
    print("  Keep this window open while you use it. Press Control-C to stop.\n", flush=True)
    with contextlib.suppress(KeyboardInterrupt):
        server.serve_forever()


if __name__ == "__main__":
    main()
