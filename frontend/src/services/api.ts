const API = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api').replace(/\/+$/, '');
export type EventItem = { _id: string; name: string; venue: string; category: string; eventDateTime: string; ticketPrice: number; seatsAvailable: number; totalSeats?: number; city?: string; description?: string };
export type SessionUser = { id: string; name: string; email: string; role: 'USER' | 'ADMIN' };
export type BookingItem = { _id: string; bookingReference: string; tickets: number; totalPrice: number; status: 'CONFIRMED' | 'CANCELLED'; bookedAt: string; eventId?: Pick<EventItem, 'name' | 'venue' | 'eventDateTime'> | null };
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API}${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } });
  } catch {
    throw new Error('Cannot reach Eventora right now. Check your connection and try again.');
  }
  const body = await response.json().catch(() => null) as ({ error?: string } & Record<string, unknown>) | null;
  if (!response.ok) throw new Error(body?.error ?? `Request failed (${response.status}). Please try again.`);
  if (!body) throw new Error('The server returned an unreadable response. Please try again.');
  return body as T;
}
export type AuthResponse = { token: string; user: SessionUser };
export const register = (input: { name: string; email: string; password: string }) => request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(input) });
export const login = (input: { email: string; password: string }) => request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(input) });
export const getEvents = (token: string, q = '') => request<{ events: EventItem[] }>(`/events${q ? `?q=${encodeURIComponent(q)}` : ''}`, { headers: { Authorization: `Bearer ${token}` } });
export const searchEvents = (token: string | null, filters: Record<string, string>) => { const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value)); const query = params.toString(); return request<{ events: EventItem[] }>(`/events${query ? `?${query}` : ''}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); };
export const bookTickets = (token: string, eventId: string, tickets: number) => request('/events/' + eventId + '/book', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ tickets }) });
export const getBookings = (token: string) => request<{ bookings: BookingItem[] }>('/bookings/me', { headers: { Authorization: `Bearer ${token}` } });
export const cancelBooking = (token: string, bookingId: string) => request('/bookings/' + bookingId + '/cancel', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
export const getMe = (token: string) => request<{ user: SessionUser }>('/auth/me', { headers: { Authorization: `Bearer ${token}` } });
export const createEvent = (token: string, event: Record<string, unknown>) => request('/events', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(event) });
export const updateEvent = (token: string, id: string, event: Record<string, unknown>) => request('/events/' + id, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(event) });
export const archiveEvent = (token: string, id: string) => request('/events/' + id, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
export const addSeats = (token: string, id: string, seats: number) => request('/events/' + id + '/add-seats', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ seats }) });
