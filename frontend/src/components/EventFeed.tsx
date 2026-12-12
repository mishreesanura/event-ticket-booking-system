import { useEffect, useState } from 'react';
import { CalendarDays, MapPin } from 'lucide-react';
import { bookTickets, getEvents, searchEvents, type EventItem } from '../services/api';

export function EventFeed({ filters = {} }: { filters?: Record<string, string> }) {
  const [events, setEvents] = useState<EventItem[]>([]); const [message, setMessage] = useState(''); const token = sessionStorage.getItem('eventora_token') ?? '';
  useEffect(() => { if (token) searchEvents(token, filters).then((result) => setEvents(result.events)).catch(() => setEvents([])); }, [token, JSON.stringify(filters)]);
  const book = async (event: EventItem) => { if (!token) { setMessage('Log in to reserve a seat.'); return; } try { await bookTickets(token, event._id, 1); setMessage(`Your seat for ${event.name} is reserved.`); setEvents((await getEvents(token)).events); } catch (error) { setMessage(error instanceof Error ? error.message : 'Booking failed'); } };
  if (!token) return <div className="feed-empty">Log in to see upcoming events and reserve your seat.</div>;
  return <section className="feed"><div className="feed-heading"><div><span className="eyebrow">LIVE FROM THE CALENDAR</span><h2>What's happening <em>next.</em></h2></div>{message && <span className="feed-message">{message}</span>}</div><div className="event-grid">{events.length ? events.map((event) => <article className="event-card" key={event._id}><span className="event-tag">{event.category}</span><h3>{event.name}</h3><p><MapPin size={12}/> {event.venue}</p><p><CalendarDays size={12}/> {new Date(event.eventDateTime).toLocaleDateString()}</p><div><strong>₹{event.ticketPrice}</strong><button className="card-book" disabled={!event.seatsAvailable} onClick={() => book(event)}>{event.seatsAvailable ? `Book · ${event.seatsAvailable} left` : 'Sold out'}</button></div></article>) : <div className="feed-empty">No upcoming events yet.</div>}</div></section>;
}
