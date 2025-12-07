import httpx
from typing import Any, Optional
from app.config.settings import settings


class AstronomyClient:
    """Клиент для Astronomy API"""
    
    def __init__(self):
        self.base_url = "https://api.astronomyapi.com"
        # Убираем пробелы и кавычки из ключей
        self.app_id = (settings.astro_app_id or "").strip().strip('"').strip("'")
        self.app_secret = (settings.astro_app_secret or "").strip().strip('"').strip("'")
        self.timeout = settings.api_timeout
    
    async def get_events(
        self,
        latitude: float,
        longitude: float,
        elevation: int = 0,
        from_date: Optional[str] = None,
        to_date: Optional[str] = None,
        body: Optional[str] = None
    ) -> dict[str, Any]:
        """Получить астрономические события"""
        import base64
        from datetime import datetime, timedelta, timezone
        
        if not self.app_id or not self.app_secret:
            return {"error": "Missing ASTRO_APP_ID/ASTRO_APP_SECRET"}
        
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            # Правильное формирование Basic Auth для Astronomy API
            auth_str = f"{self.app_id}:{self.app_secret}"
            auth_bytes = base64.b64encode(auth_str.encode('utf-8')).decode('utf-8')
            
            # Если даты не указаны, используем текущую дату и +7 дней
            if not from_date:
                now = datetime.now(timezone.utc)
                from_date = now.date().isoformat()
            if not to_date:
                now = datetime.now(timezone.utc)
                to_date = (now + timedelta(days=7)).date().isoformat()
            
            headers = {
                "Authorization": f"Basic {auth_bytes}",
                "Content-Type": "application/json",
                "User-Agent": "monolith-iss/1.0",
            }
            
            # Правильный эндпоинт: /api/v2/bodies/events
            url = f"{self.base_url}/api/v2/bodies/events"
            params = {
                "latitude": latitude,
                "longitude": longitude,
                "from": from_date,
                "to": to_date,
            }
            
            if elevation > 0:
                params["elevation"] = elevation
            if body:
                params["body"] = body
            
            try:
                response = await client.get(url, headers=headers, params=params)
                response.raise_for_status()
                return response.json()
            except httpx.HTTPStatusError as e:
                error_detail = f"HTTP {e.response.status_code}: {e.response.text}"
                return {"error": error_detail, "code": e.response.status_code}
            except Exception as e:
                return {"error": str(e)}

