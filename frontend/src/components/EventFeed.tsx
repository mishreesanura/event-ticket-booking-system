import { useEffect, useState } from 'react';
import { CalendarDays, MapPin } from 'lucide-react';
import { bookTickets, searchEvents, type EventItem } from '../services/api';

export function EventFeed({ token, filters = {}, refreshKey, onLogin, onBookingChanged }: { token: string; filters?: Record<string, string>; refreshKey: number; onLogin: () => void; onBookingChanged: () => void }) {
  const [events, setEvents] = useState<EventItem[]>([]); const [message, setMessage] = useState(''); const [loadError, setLoadError] = useState(''); const [loading, setLoading] = useState(false); const [bookingEventId, setBookingEventId] = useState<string | null>(null); const [quantities, setQuantities] = useState<Record<string, number>>({});
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    searchEvents(token, filters)
      .then((result) => { if (active) setEvents(result.events); })
      .catch((error) => { if (active) { setEvents([]); setLoadError(error instanceof Error ? error.message : 'Could not load events.'); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, JSON.stringify(filters), refreshKey]);
  const book = async (event: EventItem) => {
    if (!token) { onLogin(); return; }
    if (bookingEventId) return;
    setBookingEventId(event._id);
    try {
      const count = quantities[event._id] ?? 1;
      await bookTickets(token, event._id, count);
      setMessage(`${count} ticket(s) booked for ${event.name}.`);
      setEvents((await searchEvents(token, filters)).events);
      onBookingChanged();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Booking failed'); }
    finally { setBookingEventId(null); }
  };
  return <section className="feed" aria-labelledby="events-heading"><div className="feed-heading"><div><span className="eyebrow">LIVE FROM THE CALENDAR</span><h2 id="events-heading">What's happening <em>next.</em></h2></div>{(message || loadError) && <span className="feed-message" role="status">{message || loadError}</span>}</div><div className="event-grid">{loading ? <div className="feed-empty">Finding events for you…</div> : events.length ? events.map((event) => <article className="event-card" key={event._id}><span className="event-tag">{event.category}</span><h3>{event.name}</h3><p><MapPin size={12}/> {event.venue}{event.city ? ` · ${event.city}` : ''}</p><p><CalendarDays size={12}/> {new Date(event.eventDateTime).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</p>{event.description && <p className="event-description">{event.description}</p>}<div><strong>₹{event.ticketPrice}</strong><input className="ticket-quantity" aria-label={`Tickets for ${event.name}`} type="number" min="1" max={event.seatsAvailable} value={quantities[event._id] ?? 1} disabled={bookingEventId === event._id} onChange={(e)=>setQuantities({...quantities,[event._id]:Math.max(1,Math.min(event.seatsAvailable,Number(e.target.value)||1))})}/><button className="card-book" disabled={!event.seatsAvailable || bookingEventId === event._id} onClick={() => { if (!token || window.confirm(`Book ${quantities[event._id]??1} ticket(s) for ${event.name} for ₹${event.ticketPrice*(quantities[event._id]??1)}?`)) void book(event); }}>{bookingEventId === event._id ? 'Booking…' : !event.seatsAvailable ? 'Sold out' : token ? `Book · ${event.seatsAvailable} left` : 'Log in to book'}</button></div></article>) : <div className="feed-empty">{loadError ? 'Events could not be loaded. Try searching again.' : 'No upcoming events match these filters. Try adjusting your search.'}</div>}</div></section>;
}
