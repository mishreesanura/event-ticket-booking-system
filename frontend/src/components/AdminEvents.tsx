import { useEffect, useState, type FormEvent } from 'react';
import { addSeats, archiveEvent, createEvent, getEvents, updateEvent, type EventItem } from '../services/api';

const localDateTime = (value: string) => {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export function AdminEvents({ token, onCreated }: { token: string; onCreated: (event: EventItem) => void }) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = async () => {
    try { setEvents((await getEvents(token)).events); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not load events.'); }
  };

  useEffect(() => { void reload(); }, [token]);

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setMessage('');
    try {
      const result = await createEvent(token, {
        eventCode: values.get('code'), name: values.get('name'), venue: values.get('venue'), category: values.get('category'),
        city: values.get('city'), description: values.get('description'), eventDateTime: new Date(String(values.get('date'))).toISOString(),
        ticketPrice: Number(values.get('price')), seats: Number(values.get('seats')),
      }) as { event: EventItem };
      onCreated(result.event);
      form.reset();
      setMessage('Event published.');
      await reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to publish the event.'); }
    finally { setBusy(false); }
  };

  const saveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing || busy) return;
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setMessage('');
    try {
      await updateEvent(token, editing._id, {
        name: values.get('name'), venue: values.get('venue'), category: values.get('category'), city: values.get('city'), description: values.get('description'),
        eventDateTime: new Date(String(values.get('date'))).toISOString(), ticketPrice: Number(values.get('price')), seats: Number(values.get('seats')),
      });
      setEditing(null);
      setMessage('Event updated.');
      await reload();
      onCreated(editing);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to update the event.'); }
    finally { setBusy(false); }
  };

  const addInventory = async (item: EventItem) => {
    const raw = window.prompt(`How many seats should be added to ${item.name}?`);
    if (raw === null || raw.trim() === '') return;
    const seats = Number(raw);
    if (!Number.isInteger(seats) || seats < 1) { setMessage('Enter a positive whole number of seats.'); return; }
    try { await addSeats(token, item._id, seats); setMessage(`${seats} seats added.`); await reload(); onCreated(item); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not add seats.'); }
  };

  const archive = async (item: EventItem) => {
    if (!window.confirm(`Archive “${item.name}”? Existing booking history will remain available.`)) return;
    try { await archiveEvent(token, item._id); setMessage('Event archived.'); await reload(); onCreated(item); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not archive the event.'); }
  };

  return <section className="admin-panel" aria-label="Admin event management">
    <form className="admin-form" onSubmit={create}>
      <h3>Publish an event</h3>
      <input name="code" required minLength={2} placeholder="Event code" aria-label="Event code" />
      <input name="name" required minLength={2} placeholder="Event name" aria-label="Event name" />
      <input name="venue" required minLength={2} placeholder="Venue" aria-label="Venue" />
      <input name="category" required minLength={2} placeholder="Category" aria-label="Category" />
      <input name="city" placeholder="City" aria-label="City" />
      <input name="date" required type="datetime-local" aria-label="Event date and time" />
      <input name="price" required min="0" step="0.01" type="number" placeholder="Ticket price" aria-label="Ticket price" />
      <input name="seats" required min="1" step="1" type="number" placeholder="Seats" aria-label="Seats" />
      <textarea name="description" placeholder="A short event description" aria-label="Event description" rows={3} />
      <button className="button" disabled={busy}>{busy ? 'Saving…' : 'Publish event'}</button>
      {message && <small role="status">{message}</small>}
    </form>

    <div className="admin-list"><h3>Manage events</h3>
      {events.length ? events.map((item) => <article key={item._id}><span>{item.name} · {item.seatsAvailable} of {item.totalSeats ?? item.seatsAvailable} seats</span><div>
        <button type="button" onClick={() => setEditing(item)}>Edit</button>
        <button type="button" onClick={() => void addInventory(item)}>Add seats</button>
        <button type="button" onClick={() => void archive(item)}>Archive</button>
      </div></article>) : <p className="admin-empty">No upcoming events are available to manage.</p>}
      {editing && <form className="admin-edit-form" onSubmit={saveEdit}>
        <h4>Edit {editing.name}</h4>
        <input name="name" required minLength={2} defaultValue={editing.name} aria-label="Edit event name" />
        <input name="venue" required minLength={2} defaultValue={editing.venue} aria-label="Edit venue" />
        <input name="category" required minLength={2} defaultValue={editing.category} aria-label="Edit category" />
        <input name="city" defaultValue={editing.city ?? ''} aria-label="Edit city" />
        <input name="date" required type="datetime-local" defaultValue={localDateTime(editing.eventDateTime)} aria-label="Edit event date and time" />
        <input name="price" required min="0" step="0.01" type="number" defaultValue={editing.ticketPrice} aria-label="Edit ticket price" />
        <input name="seats" required min="1" step="1" type="number" defaultValue={editing.totalSeats ?? editing.seatsAvailable} aria-label="Edit total seats" />
        <textarea name="description" rows={3} defaultValue={editing.description ?? ''} aria-label="Edit event description" />
        <div className="admin-edit-actions"><button className="card-book" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button><button className="admin-cancel" type="button" onClick={() => setEditing(null)}>Cancel</button></div>
      </form>}
    </div>
  </section>;
}
