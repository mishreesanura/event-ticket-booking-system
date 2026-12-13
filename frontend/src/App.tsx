import { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, LogOut, MapPin, Search, Ticket } from 'lucide-react';
import { AdminEvents } from './components/AdminEvents';
import { EventFeed } from './components/EventFeed';
import { MyBookings } from './components/MyBookings';
import { getMe, login, register, type SessionUser } from './services/api';

type AuthMode = 'login' | 'register';
type EventFilters = { q: string; category: string; from: string; to: string; minPrice: string; maxPrice: string };
const emptyFilters: EventFilters = { q: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

export default function App() {
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [token, setToken] = useState(() => sessionStorage.getItem('eventora_token') ?? '');
  const [eventsVersion, setEventsVersion] = useState(0);
  const [bookingsVersion, setBookingsVersion] = useState(0);
  const [draftFilters, setDraftFilters] = useState<EventFilters>(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState<EventFilters>(emptyFilters);

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    let active = true;
    getMe(token)
      .then(({ user: sessionUser }) => { if (active) setUser(sessionUser); })
      .catch(() => {
        if (!active) return;
        sessionStorage.removeItem('eventora_token');
        setToken('');
        setUser(null);
      });
    return () => { active = false; };
  }, [token]);

  const openAuth = (mode: AuthMode) => {
    setError('');
    setAuthMode(mode);
  };

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!authMode || authBusy) return;
    setError('');
    setAuthBusy(true);
    try {
      const result = authMode === 'register'
        ? await register({ name: name.trim(), email: email.trim(), password })
        : await login({ email: email.trim(), password });
      sessionStorage.setItem('eventora_token', result.token);
      setToken(result.token);
      setUser(result.user);
      setAuthMode(null);
      setName('');
      setPassword('');
      setEventsVersion((value) => value + 1);
      setBookingsVersion((value) => value + 1);
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Unable to continue. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const logout = () => {
    sessionStorage.removeItem('eventora_token');
    setToken('');
    setUser(null);
    setEventsVersion((value) => value + 1);
    setBookingsVersion((value) => value + 1);
  };

  const updateFilter = (key: keyof EventFilters, value: string) => {
    setDraftFilters((filters) => ({ ...filters, [key]: value }));
  };

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAppliedFilters({ ...draftFilters });
  };

  return <main className="shell">
    <nav className="nav" aria-label="Main navigation">
      <a className="brand" href="#top"><span className="brand-mark"><Ticket size={19} /></span> eventora</a>
      <div className="nav-links"><a href="#discover">Discover</a><a href="#how">How it works</a></div>
      <div className="nav-actions">
        {user ? <><span className="nav-greeting">Hi, {user.name}</span><button className="login nav-account-action" onClick={logout}><LogOut size={15} /> Log out</button></> : <>
          <button className="login" onClick={() => openAuth('login')}>Log in</button>
          <button className="button button-small" onClick={() => openAuth('register')}>Get started</button>
        </>}
      </div>
    </nav>

    <section className="hero" id="top">
      <div className="hero-copy"><div className="eyebrow"><span className="live-dot" /> MAKE ROOM FOR A GOOD TIME</div><h1>Your next<br />great story <em>starts here.</em></h1><p>Find the shows, ideas and gatherings worth leaving home for. Your seat is waiting.</p><div className="hero-buttons"><a className="button" href="#discover">Explore events <span>↗</span></a><a href="#how" className="text-link">See how it works <span>→</span></a></div></div>
      <div className="hero-art" aria-label="Event ticket illustration"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="ticket-art"><div className="ticket-top"><span>LIVE / 2026</span><span>NO. 01842</span></div><div className="ticket-word">MAKE<br />SOME<br /><i>NOISE.</i></div><div className="ticket-bottom"><span>FRI · 8:30 PM</span><span>SEAT A12</span></div></div><div className="art-sticker">LIFE<br />HAPPENS<br />OUT THERE <span>✳</span></div></div>
    </section>

    <section className="search-wrap" id="discover">
      <div className="search-intro"><span>THE GOOD STUFF</span><h2>Find your thing.</h2></div>
      <form className="search-form" onSubmit={search}>
        <div className="search-panel">
          <label className="search-field"><Search /><span><small>Name or venue</small><input value={draftFilters.q} onChange={(event) => updateFilter('q', event.target.value)} placeholder="Concerts, comedy..." /></span></label>
          <label className="search-field"><MapPin /><span><small>Category</small><input value={draftFilters.category} onChange={(event) => updateFilter('category', event.target.value)} placeholder="Music, theatre..." /></span></label>
          <label className="search-field"><CalendarDays /><span><small>From date</small><input aria-label="From date" type="date" value={draftFilters.from} onChange={(event) => updateFilter('from', event.target.value)} /></span></label>
          <button aria-label="Search events" className="search-submit" type="submit"><Search /></button>
        </div>
        <div className="price-filters"><label>To date <input type="date" value={draftFilters.to} onChange={(event) => updateFilter('to', event.target.value)} /></label><label>Minimum price <input type="number" min="0" value={draftFilters.minPrice} onChange={(event) => updateFilter('minPrice', event.target.value)} /></label><label>Maximum price <input type="number" min="0" value={draftFilters.maxPrice} onChange={(event) => updateFilter('maxPrice', event.target.value)} /></label></div>
      </form>
    </section>

    {user?.role === 'ADMIN' && <AdminEvents token={token} onCreated={() => setEventsVersion((value) => value + 1)} />}
    <EventFeed token={token} filters={appliedFilters} refreshKey={eventsVersion} onLogin={() => openAuth('login')} onBookingChanged={() => setBookingsVersion((value) => value + 1)} />
    <MyBookings token={token} refreshKey={bookingsVersion} onBookingChanged={() => { setEventsVersion((value) => value + 1); setBookingsVersion((value) => value + 1); }} />
    <footer id="how"><a className="brand" href="#top"><span className="brand-mark"><Ticket size={17} /></span> eventora</a><span>Go where the good stuff happens.</span><span>© 2026 Eventora</span></footer>

    {authMode && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setAuthMode(null); }}>
      <form className="auth-card" role="dialog" aria-modal="true" onSubmit={submitAuth} aria-labelledby="auth-title">
        <button type="button" className="modal-close" aria-label="Close dialog" onClick={() => setAuthMode(null)}>×</button>
        <span className="eyebrow">WELCOME TO EVENTORA</span>
        <h2 id="auth-title">{authMode === 'login' ? 'Welcome back.' : 'Make it official.'}</h2>
        {authMode === 'register' && <label className="auth-input">Your name<input required minLength={2} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label>}
        <label className="auth-input">Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email address" /></label>
        <label className="auth-input">Password<input required minLength={8} type="password" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button auth-submit" type="submit" disabled={authBusy}>{authBusy ? 'Please wait…' : authMode === 'login' ? 'Log in' : 'Create account'} {!authBusy && <span>↗</span>}</button>
        <p className="auth-switch">{authMode === 'login' ? 'New to Eventora?' : 'Already have an account?'} <button type="button" onClick={() => openAuth(authMode === 'login' ? 'register' : 'login')}>{authMode === 'login' ? 'Create an account' : 'Log in'}</button></p>
      </form>
    </div>}
  </main>;
}
