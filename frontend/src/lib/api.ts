// Prefer build-time VITE_API_URL; fallback to same-host with backend on 8000 (when frontend on 4173)
const API_BASE =
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined'
    ? window.location.origin.replace(/4173$/, '8000')
    : 'http://localhost:8000');

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export async function getHealth() {
  return fetchJson<{ status: string; now: string }>('/health');
}

export async function getIssLast() {
  return fetchJson<any>('/last');
}

export async function getIssTrend(limit = 120) {
  return fetchJson<any>(`/iss/trend?limit=${limit}`);
}

export async function getOsdrList(limit = 8) {
  return fetchJson<{ items: any[] }>(`/osdr/list?limit=${limit}`);
}

export async function getSpaceLatest(source: string) {
  return fetchJson<{ fetched_at?: string; payload?: any; message?: string }>(`/space/${source}/latest`);
}

export async function triggerIssFetch() {
  return fetchJson<any>('/fetch');
}

export async function refreshSpace(src = 'apod,neo,flr,cme,spacex') {
  const params = new URLSearchParams({ src });
  return fetchJson<any>(`/space/refresh?${params.toString()}`);
}

export async function syncOsdr() {
  return fetchJson<any>('/osdr/sync');
}

export async function getJwstFeed(perPage = 8) {
  const params = new URLSearchParams({ source: 'jpg', perPage: String(perPage) });
  return fetchJson<{ items: { url: string; link?: string; caption?: string }[] }>(`/jwst/feed?${params.toString()}`);
}

export async function getAstronomyEvents() {
  return fetchJson<any>('/astro/events');
}

