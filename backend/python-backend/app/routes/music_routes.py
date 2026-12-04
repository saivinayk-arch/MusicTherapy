from fastapi import APIRouter, Query
from app.services.music_recommendation import spotify_service

router = APIRouter()

@router.get("/search")
def search_music(query: str = Query(min_length=1), limit: int = Query(10, ge=1, le=50)):
    return spotify_service.search_tracks(query, limit=limit)
