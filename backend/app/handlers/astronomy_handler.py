from app.clients.astronomy_client import AstronomyClient
from app.services.astronomy_service import AstronomyService
from typing import Any, Optional


async def astronomy_events_handler(
    latitude: float = 55.7558,
    longitude: float = 37.6176,
    elevation: int = 0,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    body: Optional[str] = None,
    days: Optional[int] = None,  # Для обратной совместимости
) -> dict[str, Any]:
    """
    Get astronomical events for given coordinates.
    
    Args:
        latitude: Observer latitude (-90 to 90)
        longitude: Observer longitude (-180 to 180)
        elevation: Observer elevation in meters
        from_date: Start date (YYYY-MM-DD)
        to_date: End date (YYYY-MM-DD)
        body: Specific celestial body filter
        days: Number of days from today (for backward compatibility)
    """
    from datetime import datetime, timedelta, timezone
    
    # Если указан days, вычисляем даты
    if days and not from_date and not to_date:
        now = datetime.now(timezone.utc)
        from_date = now.date().isoformat()
        to_date = (now + timedelta(days=days)).date().isoformat()
    
    try:
        client = AstronomyClient()
        service = AstronomyService(client)
        
        data = await service.get_events(
            latitude=latitude,
            longitude=longitude,
            elevation=elevation,
            from_date=from_date,
            to_date=to_date,
            body=body
        )
        
        return data
    except Exception as e:
        return {"error": f"Error fetching astronomy events: {str(e)}"}

