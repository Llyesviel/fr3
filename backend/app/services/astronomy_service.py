from app.clients.astronomy_client import AstronomyClient
from typing import Any, Optional, Dict


class AstronomyService:
    """Сервис для работы с Astronomy API"""
    
    def __init__(self, client: AstronomyClient):
        self.client = client
    
    async def get_events(
        self,
        latitude: float,
        longitude: float,
        elevation: int = 0,
        from_date: Optional[str] = None,
        to_date: Optional[str] = None,
        body: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Get astronomical events for given coordinates.
        
        Args:
            latitude: Observer latitude (-90 to 90)
            longitude: Observer longitude (-180 to 180)
            elevation: Observer elevation in meters
            from_date: Start date (YYYY-MM-DD)
            to_date: End date (YYYY-MM-DD)
            body: Specific celestial body filter
            
        Returns:
            Astronomical events data
        """
        try:
            data = await self.client.get_events(
                latitude=latitude,
                longitude=longitude,
                elevation=elevation,
                from_date=from_date,
                to_date=to_date,
                body=body
            )
            
            # Если есть ошибка, возвращаем её
            if "error" in data:
                return data
            
            # Extract events from response
            events = data.get("data", {}).get("events", []) if isinstance(data, dict) else []
            
            return {
                "coordinates": {
                    "latitude": latitude,
                    "longitude": longitude,
                    "elevation": elevation
                },
                "filters": {
                    "from_date": from_date,
                    "to_date": to_date,
                    "body": body
                },
                "events": events
            }
        except Exception as e:
            return {"error": f"Error fetching astronomy events: {str(e)}"}

