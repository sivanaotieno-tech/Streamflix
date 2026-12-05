"""Local Windows media-key bridge for Streamivio Music.

Run this on the same Windows PC as the browser. It sends standard media keys
to the active Windows media session; it does not access Spotify credentials.
"""
import json
import ctypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOST = "127.0.0.1"
PORT = 8765
ALLOWED_ORIGINS = {
    "https://streamivio.com",
    "https://www.streamivio.com",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
}
VK_MEDIA_NEXT_TRACK = 0xB0
VK_MEDIA_PREV_TRACK = 0xB1
VK_MEDIA_PLAY_PAUSE = 0xB3
KEYEVENTF_KEYUP = 0x0002

KEYS = {
    "next": VK_MEDIA_NEXT_TRACK,
    "previous": VK_MEDIA_PREV_TRACK,
    "play_pause": VK_MEDIA_PLAY_PAUSE,
}


def press_media_key(vk):
    user32 = ctypes.windll.user32
    user32.keybd_event(vk, 0, 0, 0)
    user32.keybd_event(vk, 0, KEYEVENTF_KEYUP, 0)


def origin_allowed(origin):
    if origin in ALLOWED_ORIGINS:
        return True
    # Permit this Streamivio Vercel project only, not every *.vercel.app site.
    return origin.startswith("https://streamivio-") and origin.endswith("-sivanaotieno-techs-projects.vercel.app")


class Handler(BaseHTTPRequestHandler):
    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS, GET")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        origin = self.headers.get("Origin", "")
        if origin in ALLOWED_ORIGINS or origin_allowed(origin):
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        origin = self.headers.get("Origin", "")
        if origin not in ALLOWED_ORIGINS and not origin_allowed(origin):
            self.send_json(403, {"error": "Origin not allowed"})
            return
        self.send_json(200, {})

    def do_GET(self):
        if self.path == "/health":
            self.send_json(200, {"status": "ok", "controller": "windows-media-keys"})
        else:
            self.send_json(404, {"error": "Not found"})

    def do_POST(self):
        origin = self.headers.get("Origin", "")
        if origin and origin not in ALLOWED_ORIGINS and not origin_allowed(origin):
            self.send_json(403, {"error": "Origin not allowed"})
            return
        if self.path != "/control":
            self.send_json(404, {"error": "Not found"})
            return
        try:
            length = min(int(self.headers.get("Content-Length", "0")), 2048)
            payload = json.loads(self.rfile.read(length) or b"{}")
            command = payload.get("command")
            vk = KEYS.get(command)
            if vk is None:
                self.send_json(400, {"error": "Unknown media command"})
                return
            press_media_key(vk)
            self.send_json(200, {"ok": True, "command": command})
        except Exception:
            self.send_json(500, {"error": "Could not send the media key"})


if __name__ == "__main__":
    print(f"Streamivio Music Controller listening on http://{HOST}:{PORT}")
    print("Keep this window open while using Windows media controls.")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
