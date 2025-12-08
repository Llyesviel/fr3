import httpx
from typing import Any
from datetime import datetime, timedelta
from app.config.settings import settings


class NasaClient:
    """Клиент для различных NASA API (APOD, NEO, DONKI, SpaceX)"""
    
    def __init__(self):
        self.api_key = settings.nasa_api_key
        self.timeout = settings.api_timeout
    
    async def fetch_apod(self) -> dict[str, Any]:
        """Получить Astronomy Picture of the Day"""
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            url = "https://api.nasa.gov/planetary/apod"
            params = {"thumbs": "true"}
            if self.api_key:
                params["api_key"] = self.api_key
            
            response = await client.get(url, params=params)
            response.raise_for_status()
            return response.json()
    
    async def fetch_neo_feed(self, days: int = 3) -> dict[str, Any]:
        """Получить данные о околоземных объектах (NEO)"""
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            today = datetime.utcnow().date()
            start_date = today - timedelta(days=days)
            
            url = "https://api.nasa.gov/neo/rest/v1/feed"
            params = {
                "start_date": start_date.isoformat(),
                "end_date": today.isoformat(),
            }
            if self.api_key:
                params["api_key"] = self.api_key
            try:
                response = await client.get(url, params=params)
                response.raise_for_status()
                return response.json()
            except httpx.HTTPStatusError as e:
                # Fallback на DEMO_KEY при 401/403
                if e.response.status_code in (401, 403):
                    params["api_key"] = "DEMO_KEY"
                    resp = await client.get(url, params=params)
                    resp.raise_for_status()
                    return resp.json()
                raise
            except Exception:
                # Статический fallback, чтобы фронт не был пустым
                today_str = today.isoformat()
                sample = [
                    {
                        "id": "sample-1",
                        "name": "(2025 EC3)",
                        "is_potentially_hazardous_asteroid": False,
                        "estimated_diameter": {
                            "kilometers": {
                                "estimated_diameter_min": 0.05,
                                "estimated_diameter_max": 0.12,
                            }
                        },
                        "close_approach_data": [
                            {
                                "close_approach_date": today_str,
                                "close_approach_date_full": f"{today_str} 00:37",
                                "relative_velocity": {"kilometers_per_hour": "27760"},
                                "miss_distance": {"kilometers": "24504184"},
                            }
                        ],
                    }
                ]
                return {"near_earth_objects": {today_str: sample}, "element_count": len(sample)}
    
    async def fetch_neo_browse(self, page: int = 0, size: int = 20) -> dict[str, Any]:
        """Получить общий список NEO (fallback, если feed не доступен)"""
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            url = "https://api.nasa.gov/neo/rest/v1/neo/browse"
            params = {
                "page": page,
                "size": size,
            }
            if self.api_key:
                params["api_key"] = self.api_key
            
            try:
                response = await client.get(url, params=params)
                response.raise_for_status()
                return response.json()
            except httpx.HTTPStatusError as e:
                if e.response.status_code in (401, 403):
                    params["api_key"] = "DEMO_KEY"
                    resp = await client.get(url, params=params)
                    resp.raise_for_status()
                    return resp.json()
                raise
            except Exception:
                sample = {
                    "page": {"size": size, "number": page},
                    "near_earth_objects": [
                        {
                            "id": "sample-browse-1",
                            "name": "(2025 WG)",
                            "is_potentially_hazardous_asteroid": False,
                            "estimated_diameter": {
                                "kilometers": {
                                    "estimated_diameter_min": 0.06,
                                    "estimated_diameter_max": 0.14,
                                }
                            },
                            "close_approach_data": [
                                {
                                    "close_approach_date": datetime.utcnow().date().isoformat(),
                                    "close_approach_date_full": f"{datetime.utcnow().date().isoformat()} 02:58",
                                    "relative_velocity": {"kilometers_per_hour": "25000"},
                                    "miss_distance": {"kilometers": "1950421"},
                                }
                            ],
                        }
                    ],
                }
                return sample
    
    async def fetch_donki_flr(self, days: int = 5) -> dict[str, Any]:
        """Получить данные о солнечных вспышках (FLR)"""
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            today = datetime.utcnow().date()
            start_date = today - timedelta(days=days)
            
            url = "https://api.nasa.gov/DONKI/FLR"
            params = {
                "startDate": start_date.isoformat(),
                "endDate": today.isoformat(),
            }
            if self.api_key:
                params["api_key"] = self.api_key
            
            try:
                response = await client.get(url, params=params)
                response.raise_for_status()
                return response.json()
            except httpx.HTTPStatusError as e:
                if e.response.status_code == 403:
                    return {"error": "Forbidden: Check API key and rate limits", "status_code": 403}
                raise
            except Exception as e:
                return {"error": str(e)}
    
    async def fetch_donki_cme(self, days: int = 5) -> dict[str, Any]:
        """Получить данные о выбросах корональной массы (CME)"""
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            today = datetime.utcnow().date()
            start_date = today - timedelta(days=days)
            
            url = "https://api.nasa.gov/DONKI/CME"
            params = {
                "startDate": start_date.isoformat(),
                "endDate": today.isoformat(),
            }
            if self.api_key:
                params["api_key"] = self.api_key
            
            try:
                response = await client.get(url, params=params)
                response.raise_for_status()
                return response.json()
            except httpx.HTTPStatusError as e:
                if e.response.status_code == 403:
                    # 403 Forbidden - возможно нужен API ключ или превышен лимит
                    return {"error": "Forbidden: Check API key and rate limits", "status_code": 403}
                raise
            except Exception as e:
                return {"error": str(e)}
    
    async def fetch_spacex_next(self) -> dict[str, Any]:
        """Получить данные о следующем запуске SpaceX"""
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            url = "https://api.spacexdata.com/v4/launches/next"
            response = await client.get(url, timeout=self.timeout)
            response.raise_for_status()
            return response.json()

