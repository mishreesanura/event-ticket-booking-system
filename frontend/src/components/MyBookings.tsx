import { useEffect, useState } from 'react';
import { cancelBooking, getBookings, type BookingItem } from '../services/api';

export function MyBookings({ token, refreshKey, onBookingChanged }: { token: string; refreshKey: number; onBookingChanged: () => void }) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (!token) { setBookings([]); return; }
    let active = true;
    setMessage('');
    setLoading(true);
    getBookings(token)
      .then(({ bookings: latest }) => { if (active) setBookings(latest); })
      .catch((error) => { if (active) setMessage(error instanceof Error ? error.message : 'Could not load your bookings.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, refreshKey]);

  if (!token) return null;

  const cancel = async (id: string) => {
    setCancellingId(id);
    setMessage('');
    try {
      await cancelBooking(token, id);
      setMessage('Booking cancelled and seats restored.');
      setBookings((await getBookings(token)).bookings);
      onBookingChanged();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Cancellation failed. Please try again.');
    } finally { setCancellingId(null); }
  };

  return <section className="bookings" aria-labelledby="bookings-heading">
    <div className="feed-heading"><div><span className="eyebrow">YOUR PLANS</span><h2 id="bookings-heading">My <em>bookings.</em></h2></div>{message && <span className="feed-message" role="status">{message}</span>}</div>
    {loading ? <div className="feed-empty">Loading your bookings…</div> : bookings.length ? <div className="booking-list">{bookings.map((booking) => {
      const event = booking.eventId;
      const canCancel = booking.status === 'CONFIRMED' && !!event && new Date(event.eventDateTime).getTime() > Date.now();
      return <article className="booking-row" key={booking._id}>
        <div><span className="event-tag">{booking.status}</span><h3>{event?.name ?? 'Event'}</h3><p>{event?.venue}{event?.eventDateTime && ` · ${new Date(event.eventDateTime).toLocaleDateString()}`}</p></div>
        <div className="booking-meta"><strong>{booking.bookingReference}</strong><span>{booking.tickets} ticket{booking.tickets > 1 ? 's' : ''} · ₹{booking.totalPrice}</span>{canCancel && <button className="card-book" disabled={cancellingId === booking._id} onClick={() => void cancel(booking._id)}>{cancellingId === booking._id ? 'Cancelling…' : 'Cancel booking'}</button>}</div>
      </article>;
    })}</div> : <div className="feed-empty">You don’t have any bookings yet. Find an event above and reserve your seat.</div>}
  </section>;
}
