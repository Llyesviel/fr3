from fastapi import APIRouter, Query
from typing import Optional
from app.handlers.astronomy_handler import astronomy_events_handler

router = APIRouter()


@router.get("/astro/events")
async def events(
    latitude: float = Query(55.7558, ge=-90, le=90, description="Observer latitude"),
    longitude: float = Query(37.6176, ge=-180, le=180, description="Observer longitude"),
    elevation: int = Query(0, ge=0, description="Observer elevation in meters"),
    from_date: Optional[str] = Query(None, description="Start date (YYYY-MM-DD)"),
    to_date: Optional[str] = Query(None, description="End date (YYYY-MM-DD)"),
    body: Optional[str] = Query(None, description="Celestial body filter"),
    days: Optional[int] = Query(None, ge=1, le=30, description="Number of days from today (for backward compatibility)"),
):
    """
    Get astronomical events for given coordinates.
    
    Proxies to AstronomyAPI with error handling.
    
    Args:
        latitude: Observer latitude (-90 to 90)
        longitude: Observer longitude (-180 to 180)
        elevation: Observer elevation in meters
        from_date: Start date filter
        to_date: End date filter
        body: Specific celestial body filter
        days: Number of days from today (for backward compatibility)
    """
    return await astronomy_events_handler(
        latitude=latitude,
        longitude=longitude,
        elevation=elevation,
        from_date=from_date,
        to_date=to_date,
        body=body,
        days=days,
    )

