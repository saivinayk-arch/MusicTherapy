import spotipy
from spotipy.oauth2 import SpotifyClientCredentials
from config import settings
import logging
import requests

class SpotifyService:
    def _initialize_spotify(self):
        try:
            auth_manager = SpotifyClientCredentials(
                client_id=settings.SPOTIFY_CLIENT_ID,
                client_secret=settings.SPOTIFY_CLIENT_SECRET
            )
            self.sp = spotipy.Spotify(auth_manager=auth_manager)
            logging.info("Spotify client initialized successfully.")
        except Exception as e:
            logging.error(f"Failed to initialize Spotify client: {str(e)}")
            self.sp = None

    def __init__(self):
        self._initialize_spotify()

    def search_tracks(self, query: str, limit: int = 5):
        """Spotify first; if it is unavailable (e.g. 403 for non-Premium app owners) use iTunes."""
        tracks = self._search_spotify(query, limit)
        return tracks or self._search_itunes(query, limit)

    def _search_itunes(self, query: str, limit: int):
        """Free, keyless fallback with 30s previews and artwork (same track shape as Spotify)."""
        try:
            resp = requests.get(
                "https://itunes.apple.com/search",
                params={"term": query, "media": "music", "entity": "song", "limit": limit},
                timeout=8,
            )
            resp.raise_for_status()
            tracks = []
            for item in resp.json().get("results", []):
                if not item.get("trackId"):
                    continue
                tracks.append({
                    "spotify_track_id": f"itunes_{item['trackId']}",
                    "title": item.get("trackName") or "Unknown Title",
                    "artist": item.get("artistName") or "Unknown Artist",
                    "album": item.get("collectionName") or "Unknown Album",
                    "duration": (item.get("trackTimeMillis") or 0) // 1000,
                    "preview_url": item.get("previewUrl") or "",
                    "album_art_url": (item.get("artworkUrl100") or "").replace("100x100", "300x300"),
                    "spotify_uri": item.get("trackViewUrl") or "",
                })
            return tracks
        except Exception as e:
            logging.error(f"iTunes fallback search failed for '{query}': {e}")
            return []

    def _search_spotify(self, query: str, limit: int):
        if not self.sp:
            self._initialize_spotify()
            if not self.sp:
                return []
        
        try:
            logging.info(f"Searching Spotify for: {query}")
            results = self.sp.search(q=query, limit=limit, type='track')
            tracks = []
            
            for item in (results.get('tracks') or {}).get('items') or []:
                if not item or not item.get("id"):
                    continue
                album_images = (item.get('album') or {}).get('images') or []
                album_art = album_images[0]['url'] if album_images else ""
                artists = item.get("artists") or [{}]

                track_info = {
                    "spotify_track_id": item.get("id"),
                    "title": item.get("name"),
                    "artist": artists[0].get("name", "Unknown Artist"),
                    "album": (item.get("album") or {}).get("name", "Unknown Album"),
                    "duration": (item.get("duration_ms") or 0) // 1000,  # In seconds
                    "preview_url": item.get("preview_url") or "",
                    "album_art_url": album_art,
                    "spotify_uri": item.get("uri")
                }
                # Optional details we can fetch if needed: tempo, mood (via audio features)
                tracks.append(track_info)
            return tracks
        except Exception as e:
            logging.error(f"Error searching Spotify for '{query}': {str(e)}")
            return []
