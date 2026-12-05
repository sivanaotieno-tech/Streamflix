import asyncio
import dataclasses
import json
import os
import re
import sys
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

import requests
from requests.exceptions import RequestException
from spotapi import Public

from catalog import CatalogUnavailable, fetch_titles, get_catalog, get_categories, get_featured, get_genres, normalize

IMDB_ID_PATTERN = re.compile(r"^tt\\d+$")
IMDB_TYPES = {"movie", "tv"}
IMDB_GENRES = {
    "action", "adventure", "animation", "biography", "comedy", "crime",
    "drama", "family", "fantasy", "history", "horror", "music", "mystery",
    "romance", "sci_fi", "sport", "thriller", "war", "western",
}


def describe_video_url(stream_url):
    """Classify a configured HTTPS playback URL; never fetch or proxy the media."""
    if not isinstance(stream_url, str) or not stream_url.strip():
        return None
    parsed = urlsplit(stream_url.strip())
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        return None
    path = parsed.path.lower()
    if path.endswith(".m3u8"):
        fmt = "hls"
    elif path.endswith(".mp4"):
        fmt = "mp4"
    else:
        fmt = "external"
    return {"stream_url": stream_url.strip(), "format": fmt, "delivery": "external-provider"}


def _plain(value):
    if dataclasses.is_dataclass(value):
        return dataclasses.asdict(value)
    if isinstance(value, dict):
        return value
    if hasattr(value, "model_dump"):
        return value.model_dump()
    if hasattr(value, "__dict__"):
        return vars(value)
    return {}


def _spotify_result(item, kind):
    raw = _plain(item)
    item_id = raw.get("id") or getattr(item, "id", None)
    name = raw.get("name") or getattr(item, "name", None)
    uri = raw.get("uri") or getattr(item, "uri", None)
    if not item_id and isinstance(uri, str):
        item_id = uri.rsplit(":", 1)[-1]
    if not item_id or not name:
        return None

    artists_raw = raw.get("artists") or getattr(item, "artists", ()) or ()
    artists = []
    for artist in artists_raw:
        artist_data = _plain(artist)
        artist_name = artist_data.get("name") or getattr(artist, "name", None)
        if artist_name:
            artists.append(str(artist_name))

    album = _plain(raw.get("album") or getattr(item, "album", None))
    images = raw.get("images") or album.get("images") or ()
    image = ""
    if images:
        first = _plain(images[0])
        image = first.get("url") or first.get("src") or ""
        if not image and isinstance(images[0], str):
            image = images[0]

    spotify_url = "https://open.spotify.com/" + kind + "/" + str(item_id)
    embed_url = "https://open.spotify.com/embed/" + kind + "/" + str(item_id) if kind in {"track", "album", "playlist"} else ""
    return {
        "id": str(item_id),
        "type": kind,
        "name": str(name),
        "artists": artists,
        "image": str(image),
        "spotifyUrl": spotify_url,
        "embedUrl": embed_url,
    }


def search_spotify(query, types):
    hits = asyncio.run(Public.search(query, types=types, limit=8))
    results = []
    for kind in types:
        collection = getattr(hits, kind + "s", ()) or ()
        for item in collection:
            mapped = _spotify_result(item, kind)
            if mapped:
                results.append(mapped)
    return results


class MetadataHandler(BaseHTTPRequestHandler):
    def send_json(self, status, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        request = urlsplit(self.path)
        query = parse_qs(request.query)
        path = request.path.rstrip("/") or "/"

        if path == "/health":
            self.send_json(HTTPStatus.OK, {"status": "ok", "database": "local-json", "supabase": False})
            return
        if path == "/music-scrape":
            q = query.get("q", [""])[0].strip()[:100]
            requested_types = query.get("type", ["track,album,artist,playlist"])[0]
            allowed_types = {"track", "album", "artist", "playlist"}
            types = tuple(value for value in requested_types.split(",") if value in allowed_types)
            if len(q) < 2:
                self.send_json(HTTPStatus.OK, {"results": [], "source": "SpotAPI"})
                return
            if not types:
                self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Choose a valid music category"})
                return
            try:
                results = search_spotify(q, types)
                self.send_json(HTTPStatus.OK, {"results": results, "source": "SpotAPI"})
                return
            except Exception as error:
                print(f"SpotAPI search failed: {error}", file=sys.stderr, flush=True)
                self.send_json(HTTPStatus.BAD_GATEWAY, {"results": [], "source": "SpotAPI", "error": "Spotify's public catalogue is temporarily unavailable. Please try again."})
                return
        try:
            if path == "/catalog":
                self.send_json(HTTPStatus.OK, get_catalog(query))
                return
            if path == "/categories":
                self.send_json(HTTPStatus.OK, get_categories())
                return
            if path == "/genres":
                self.send_json(HTTPStatus.OK, get_genres())
                return
            if path == "/featured":
                self.send_json(HTTPStatus.OK, get_featured())
                return
            if path == "/playback":
                title_id = query.get("id", [""])[0].strip()
                if not title_id:
                    self.send_json(HTTPStatus.BAD_REQUEST, {"error": "A catalog title id is required"})
                    return
                title = next((row for row in fetch_titles() if row.get("id") == title_id), None)
                if title is None:
                    self.send_json(HTTPStatus.NOT_FOUND, {"available": False, "error": "Title not found"})
                    return
                item = normalize(title)
                playback = describe_video_url(title.get("video_url"))
                if not playback:
                    self.send_json(HTTPStatus.NOT_FOUND, {
                        "id": title_id,
                        "available": False,
                        "title": item["title"],
                        "message": "No valid HTTPS playback URL is configured. Add a video_url for a video you own or are licensed to distribute.",
                    })
                    return
                self.send_json(HTTPStatus.OK, {
                    "id": title_id,
                    "available": True,
                    "title": item["title"],
                    **playback,
                    "source": title.get("video_source") or "configured-authorized-source",
                })
                return
            if path == "/search":
                self.send_json(HTTPStatus.GONE, {
                    "result_count": 0,
                    "results": [],
                    "error": "External IMDb search is disabled until Streamivio has a commercial metadata licence.",
                })
                return
            if path == "/popular":
                title_type = query.get("type", ["movie"])[0].strip().lower()
                genre = query.get("genre", [""])[0].strip().lower()
                if title_type not in IMDB_TYPES:
                    self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Type must be movie or tv"})
                    return
                if genre and genre not in IMDB_GENRES:
                    self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Unsupported IMDb genre"})
                    return
                data = get_catalog({
                    "type": [title_type],
                    "genre": [genre] if genre else [""],
                    "sort": ["rating"],
                    "limit": ["50"],
                    "offset": ["0"],
                })
                self.send_json(HTTPStatus.OK, {
                    "result_count": data["total"],
                    "results": data["results"],
                    "source": "Streamivio Library",
                })
                return
            if path == "/title":
                title_id = query.get("id", [""])[0].strip()
                local = next((row for row in fetch_titles() if row.get("id") == title_id), None)
                if local:
                    self.send_json(HTTPStatus.OK, normalize(local))
                    return
                self.send_json(HTTPStatus.NOT_FOUND, {"id": title_id, "error": "Title is not in the local Streamivio catalogue"})
                return
            self.send_json(HTTPStatus.NOT_FOUND, {"error": "Route not found"})
        except ValueError as error:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": str(error)})
            return
        except CatalogUnavailable as error:
            self.send_json(HTTPStatus.SERVICE_UNAVAILABLE, {
                "error": "Streamivio catalog is unavailable",
                "detail": str(error)
            })
            return
        except (
            RequestException, OSError, TypeError, KeyError,
            AttributeError, IndexError, UnboundLocalError,
        ) as error:
            print(f"Streamivio API request failed: {error}", file=sys.stderr, flush=True)
            if path == "/search":
                self.send_json(HTTPStatus.BAD_GATEWAY, {"result_count": 0, "results": [], "error": "IMDb search is currently unavailable"})
                return
            if path == "/title":
                self.send_json(HTTPStatus.BAD_GATEWAY, {"name": None, "description": "Local title metadata is currently unavailable", "error": "Local title metadata is unavailable"})
                return
            self.send_json(HTTPStatus.BAD_GATEWAY, {"error": "Local catalogue lookup failed"})

    def log_message(self, format, *args):
        print(f"Streamivio catalog service: {format % args}", file=sys.stderr, flush=True)


handler = MetadataHandler

if __name__ == "__main__":
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8001"))
    server = ThreadingHTTPServer((host, port), MetadataHandler)
    print(f"Streamivio catalog service listening at http://{host}:{port}", flush=True)
    server.serve_forever()
