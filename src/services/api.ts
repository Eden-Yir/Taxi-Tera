import type {
  AuthUser,
  PlaceOrigin,
  RouteResponse,
  SearchHistoryEntry,
  Terminal,
} from '../types/terminal';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, init);
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const serverMessage =
      payload && typeof payload === 'object' && 'error' in payload && typeof (payload as { error: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `Request failed with status ${response.status}`;
    throw new ApiError(serverMessage, response.status);
  }

  return payload as T;
}

export async function fetchTerminals(params?: {
  query?: string;
  subcity?: string;
  corridor?: string;
}): Promise<{ terminals: Terminal[]; totalCount: number }> {
  const search = new URLSearchParams();
  if (params?.query) search.set('q', params.query);
  if (params?.subcity && params.subcity !== 'all') search.set('subcity', params.subcity);
  if (params?.corridor && params.corridor !== 'all') search.set('corridor', params.corridor);

  const qs = search.toString();
  return requestJson(`/api/terminals${qs ? `?${qs}` : ''}`);
}

export async function geocodePlace(
  query: string
): Promise<{ results: PlaceOrigin[]; partialWarning?: string }> {
  return requestJson(`/api/geocode?q=${encodeURIComponent(query)}`);
}

export async function reverseGeocode(lat: number, lng: number): Promise<PlaceOrigin> {
  const res = await requestJson<{
    label: string;
    sublabel: string;
    lat: number;
    lng: number;
  }>(`/api/reverse?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`);

  return {
    id: `pin-${Date.now()}`,
    label: res.label,
    sublabel: res.sublabel,
    lat: res.lat,
    lng: res.lng,
  };
}

export async function fetchRoute(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number }
): Promise<RouteResponse> {
  return requestJson('/api/route', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ origin, destination }),
  });
}

export async function registerAccount(
  name: string,
  email: string,
  password: string
): Promise<{ token: string; user: AuthUser }> {
  return requestJson('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
}

export async function loginAccount(
  email: string,
  password: string
): Promise<{ token: string; user: AuthUser }> {
  return requestJson('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export async function fetchCurrentUser(token: string): Promise<{ user: AuthUser }> {
  return requestJson('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function logoutAccount(token: string): Promise<void> {
  await requestJson('/api/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function fetchServerHistory(
  token: string
): Promise<{ items: SearchHistoryEntry[] }> {
  return requestJson('/api/history', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function saveServerHistory(
  token: string,
  entry: Omit<SearchHistoryEntry, 'id' | 'timestamp'>
): Promise<{ item: SearchHistoryEntry; items: SearchHistoryEntry[] }> {
  return requestJson('/api/history', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(entry),
  });
}

export async function deleteServerHistoryItem(
  token: string,
  id: string
): Promise<{ items: SearchHistoryEntry[] }> {
  return requestJson(`/api/history/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function clearServerHistory(
  token: string
): Promise<{ items: SearchHistoryEntry[] }> {
  return requestJson('/api/history', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}
