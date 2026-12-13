import { useEffect, useState } from 'react';
import { CalendarDays, MapPin } from 'lucide-react';
import { bookTickets, getEvents, searchEvents, type EventItem } from '../services/api';

export function EventFeed({ token, filters = {}, onLogin }: { token: string; filters?: Record<string, string>; onLogin: () => void }) {
  const [events, setEvents] = useState<EventItem[]>([]); const [message, setMessage] = useState(''); const [loading, setLoading] = useState(false); const [quantities, setQuantities] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!token) { setEvents([]); return; }
    let active = true;
    setLoading(true);
    searchEvents(token, filters)
      .then((result) => { if (active) setEvents(result.events); })
      .catch((error) => { if (active) { setEvents([]); setMessage(error instanceof Error ? error.message : 'Could not load events.'); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, JSON.stringify(filters)]);
  const book = async (event: EventItem) => { if (!token) { setMessage('Log in to reserve a seat.'); return; } try { const count = quantities[event._id] ?? 1; await bookTickets(token, event._id, count); setMessage(`${count} ticket(s) booked for ${event.name}.`); setEvents((await searchEvents(token, filters)).events); } catch (error) { setMessage(error instanceof Error ? error.message : 'Booking failed'); } };
  if (!token) return <section className="feed feed-locked"><div><span className="eyebrow">YOUR NEXT NIGHT OUT</span><h2>Events worth <em>showing up for.</em></h2><p>Log in to browse the calendar, find your seat and keep all your plans in one place.</p></div><button className="button" onClick={onLogin}>Log in to explore <span>↗</span></button></section>;
  return <section className="feed"><div className="feed-heading"><div><span className="eyebrow">LIVE FROM THE CALENDAR</span><h2>What's happening <em>next.</em></h2></div>{message && <span className="feed-message" role="status">{message}</span>}</div><div className="event-grid">{loading ? <div className="feed-empty">Finding events for you…</div> : events.length ? events.map((event) => <article className="event-card" key={event._id}><span className="event-tag">{event.category}</span><h3>{event.name}</h3><p><MapPin size={12}/> {event.venue}</p><p><CalendarDays size={12}/> {new Date(event.eventDateTime).toLocaleDateString()}</p><div><strong>₹{event.ticketPrice}</strong><input className="ticket-quantity" aria-label={`Tickets for ${event.name}`} type="number" min="1" max={event.seatsAvailable} value={quantities[event._id] ?? 1} onChange={(e)=>setQuantities({...quantities,[event._id]:Math.max(1,Math.min(event.seatsAvailable,Number(e.target.value)||1))})}/><button className="card-book" disabled={!event.seatsAvailable} onClick={() => { if (window.confirm(`Book ${quantities[event._id]??1} ticket(s) for ${event.name} for ₹${event.ticketPrice*(quantities[event._id]??1)}?`)) void book(event); }}>{event.seatsAvailable ? `Book · ${event.seatsAvailable} left` : 'Sold out'}</button></div></article>) : <div className="feed-empty">No upcoming events match these filters. Try adjusting your search.</div>}</div></section>;
}
