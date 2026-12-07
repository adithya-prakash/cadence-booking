import { useEffect, useState } from 'react';
import { Calendar, Clock, LayoutGrid, LogIn, LogOut } from 'lucide-react';
import type { Booking, HostProfile } from './types';
import { DEFAULT_WEEKLY_AVAILABILITY } from './data/seed';
import { useAppStore } from './store/useAppStore';
import { PublicHostPage } from './components/PublicHostPage';
import { BookingFlowPage } from './components/BookingFlowPage';
import { DashboardPage } from './components/DashboardPage';
import { LoginPage } from './components/LoginPage';
import { QuickAppointPage } from './components/QuickAppointPage';
import { Toast } from './components/Toast';

type RouteView =
  | { kind: 'login' }
  | { kind: 'dashboard' }
  | { kind: 'appoint'; hostId?: string }
  | { kind: 'host'; username: string }
  | { kind: 'event'; username: string; slug: string };

function parsePath(pathname: string, users: HostProfile[], fallbackUsername: string): RouteView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/login') {
    return { kind: 'login' };
  }
  if (clean === '/dashboard') {
    return { kind: 'dashboard' };
  }
  if (clean === '/appoint') {
    return { kind: 'appoint' };
  }
  const parts = clean.split('/').filter(Boolean);
  if (parts.length >= 1) {
    const candidateUser = users.find((u) => u.username === parts[0]);
    if (candidateUser) {
      if (parts.length >= 2) {
        return { kind: 'event', username: candidateUser.username, slug: parts[1] };
      }
      return { kind: 'host', username: candidateUser.username };
    }
  }
  return { kind: 'host', username: fallbackUsername };
}

export function App() {
  const {
    state,
    currentUser,
    signIn,
    signInById,
    signOut,
    registerUser,
    toggleEventActive,
    upsertEventType,
    deleteEventType,
    updateAvailability,
    addBooking,
    updateBookingStatus,
    rescheduleBooking,
  } = useAppStore();

  const fallbackUsername = currentUser?.username ?? state.users[0]?.username ?? 'elenavance';

  const [route, setRoute] = useState<RouteView>(() =>
    parsePath(window.location.pathname, state.users, fallbackUsername)
  );
  const [reschedulingBooking, setReschedulingBooking] = useState<Booking | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const timer = setTimeout(() => setToastMsg(null), 2800);
    return () => clearTimeout(timer);
  }, [toastMsg]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePath(window.location.pathname, state.users, fallbackUsername));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [state.users, fallbackUsername]);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setRoute(parsePath(path, state.users, fallbackUsername));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Resolve target host for public booking views
  const publicHost: HostProfile =
    route.kind === 'host' || route.kind === 'event'
      ? state.users.find((u) => u.username === route.username) ?? state.users[0]
      : currentUser ?? state.users[0];

  const publicHostEvents = state.eventTypes.filter((e) => e.hostId === publicHost.id);
  const publicHostAvailability =
    state.availabilities[publicHost.id] ?? DEFAULT_WEEKLY_AVAILABILITY;
  const publicHostBookings = state.bookings.filter((b) => b.hostId === publicHost.id);

  const activeEventForRoute =
    route.kind === 'event'
      ? publicHostEvents.find((e) => e.slug === route.slug) ?? null
      : null;

  const isDashboard = route.kind === 'dashboard';
  const isLogin = route.kind === 'login';
  const isAppoint = route.kind === 'appoint';

  const currentPathLabel =
    route.kind === 'login'
      ? '/login'
      : route.kind === 'dashboard'
      ? '/dashboard'
      : route.kind === 'appoint'
      ? '/appoint'
      : route.kind === 'event'
      ? `/${publicHost.username}/${route.slug}`
      : `/${publicHost.username}`;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Architectural Navigation Bar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          height: '49px',
          backgroundColor: 'rgba(249, 248, 246, 0.94)',
          backdropFilter: 'blur(6px)',
          borderBottom: '1px solid var(--border-hairline)',
          padding: '0 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <button
            type="button"
            onClick={() => {
              setReschedulingBooking(null);
              navigate(`/${publicHost.username}`);
            }}
            style={{
              border: 'none',
              background: 'transparent',
              padding: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '3px',
                backgroundColor: 'var(--accent)',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-serif)',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              C
            </span>
            <span
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '18px',
                fontWeight: 500,
                letterSpacing: '-0.02em',
              }}
            >
              Cadence
            </span>
          </button>

          <span
            className="font-mono-tabular"
            style={{
              fontSize: '11.5px',
              color: 'var(--ink-muted)',
              borderLeft: '1px solid var(--border-hairline)',
              paddingLeft: '12px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {currentPathLabel}
          </span>
        </div>

        {/* Right Controls: Mode Switcher + Account Pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <nav
            aria-label="Primary mode"
            style={{
              display: 'inline-flex',
              border: '1px solid var(--border-hairline)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-surface)',
              padding: '2px',
              gap: '2px',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setReschedulingBooking(null);
                navigate(`/${publicHost.username}`);
              }}
              style={{
                border: 'none',
                borderRadius: '3px',
                padding: '5px 10px',
                fontSize: '12.5px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: !isDashboard && !isLogin && !isAppoint ? 'var(--ink-primary)' : 'transparent',
                color: !isDashboard && !isLogin && !isAppoint ? '#FFFFFF' : 'var(--ink-secondary)',
              }}
            >
              <Calendar size={13} />
              <span>Book</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setReschedulingBooking(null);
                navigate('/appoint');
              }}
              style={{
                border: 'none',
                borderRadius: '3px',
                padding: '5px 10px',
                fontSize: '12.5px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: isAppoint ? 'var(--ink-primary)' : 'transparent',
                color: isAppoint ? '#FFFFFF' : 'var(--ink-secondary)',
              }}
            >
              <Clock size={13} />
              <span>Find Free Time</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setReschedulingBooking(null);
                navigate('/dashboard');
              }}
              style={{
                border: 'none',
                borderRadius: '3px',
                padding: '5px 10px',
                fontSize: '12.5px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: isDashboard ? 'var(--ink-primary)' : 'transparent',
                color: isDashboard ? '#FFFFFF' : 'var(--ink-secondary)',
              }}
            >
              <LayoutGrid size={13} />
              <span>Dashboard</span>
            </button>
          </nav>

          {currentUser ? (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className="btn"
                style={{ padding: '4px 9px', fontSize: '12px' }}
                onClick={() => navigate('/login')}
                title="Switch user account"
              >
                <span
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '3px',
                    backgroundColor: 'var(--accent)',
                    color: '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--font-serif)',
                    fontSize: '10px',
                  }}
                >
                  {currentUser.avatarInitials}
                </span>
                <span>{currentUser.name.split(' ')[0]}</span>
              </button>
              <button
                type="button"
                aria-label="Sign out"
                title="Sign out"
                className="btn btn-ghost"
                style={{ padding: '5px 7px' }}
                onClick={() => {
                  signOut();
                  showToast('Signed out');
                  navigate('/login');
                }}
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '5px 11px', fontSize: '12.5px' }}
              onClick={() => navigate('/login')}
            >
              <LogIn size={13} />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main style={{ flex: 1 }}>
        {(route.kind === 'login' || (route.kind === 'dashboard' && !currentUser)) && (
          <LoginPage
            users={state.users}
            onSignIn={(email, password) => {
              const res = signIn(email, password);
              if (res.ok && res.user) {
                showToast(`Signed in as ${res.user.name}`);
                navigate('/dashboard');
              }
              return res;
            }}
            onQuickSignIn={(userId) => {
              const u = state.users.find((item) => item.id === userId);
              signInById(userId);
              if (u) showToast(`Signed in as ${u.name}`);
              navigate('/dashboard');
            }}
            onRegister={(params) => {
              const res = registerUser(params);
              if (res.ok && res.user) {
                showToast(`Welcome, ${res.user.name}`);
                navigate('/dashboard');
              }
              return res;
            }}
          />
        )}

        {route.kind === 'dashboard' && currentUser && (
          <DashboardPage
            host={currentUser}
            eventTypes={state.eventTypes.filter((e) => e.hostId === currentUser.id)}
            availability={state.availabilities[currentUser.id] ?? DEFAULT_WEEKLY_AVAILABILITY}
            bookings={state.bookings.filter((b) => b.hostId === currentUser.id)}
            onToggleEventActive={toggleEventActive}
            onUpsertEventType={upsertEventType}
            onDeleteEventType={deleteEventType}
            onUpdateAvailability={(avail) => updateAvailability(currentUser.id, avail)}
            onUpdateBookingStatus={updateBookingStatus}
            onStartReschedule={(booking) => {
              setReschedulingBooking(booking);
              navigate(`/${currentUser.username}/${booking.eventSlug}`);
            }}
            onPreviewEvent={(slug) => {
              setReschedulingBooking(null);
              navigate(`/${currentUser.username}/${slug}`);
            }}
            onNotify={showToast}
          />
        )}

        {route.kind === 'appoint' && (
          <QuickAppointPage
            users={state.users}
            availabilities={state.availabilities}
            bookings={state.bookings}
            initialHostId={route.hostId ?? publicHost.id}
            currentUser={currentUser}
            onCreateBooking={addBooking}
            onNotify={showToast}
          />
        )}

        {route.kind === 'host' && (
          <PublicHostPage
            host={publicHost}
            allUsers={state.users}
            eventTypes={publicHostEvents}
            onSelectUser={(username) => {
              setReschedulingBooking(null);
              navigate(`/${username}`);
            }}
            onSelectEvent={(slug) => {
              setReschedulingBooking(null);
              navigate(`/${publicHost.username}/${slug}`);
            }}
            onOpenQuickAppoint={() => {
              setReschedulingBooking(null);
              navigate('/appoint');
            }}
          />
        )}

        {route.kind === 'event' && activeEventForRoute && (
          <BookingFlowPage
            key={`${publicHost.id}-${activeEventForRoute.id}`}
            host={publicHost}
            eventType={activeEventForRoute}
            availability={publicHostAvailability}
            bookings={publicHostBookings}
            reschedulingBooking={reschedulingBooking}
            onBackToHost={() => {
              setReschedulingBooking(null);
              navigate(`/${publicHost.username}`);
            }}
            onCreateBooking={addBooking}
            onCompleteReschedule={(id, startIso, endIso, tz) => {
              rescheduleBooking(id, startIso, endIso, tz);
              setReschedulingBooking(null);
            }}
            onCancelBooking={(id) => updateBookingStatus(id, 'cancelled')}
            onNotify={showToast}
          />
        )}

        {route.kind === 'event' && !activeEventForRoute && (
          <div style={{ maxWidth: '520px', margin: '64px auto', padding: '0 20px', textAlign: 'center' }}>
            <h1 style={{ fontSize: '26px', marginBottom: '10px' }}>Event type not found</h1>
            <p style={{ color: 'var(--ink-secondary)', marginBottom: '20px' }}>
              This scheduling link may have been renamed or removed.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate(`/${publicHost.username}`)}
            >
              View {publicHost.name}&apos;s event types
            </button>
          </div>
        )}
      </main>

      <Toast message={toastMsg} />
    </div>
  );
}

export default App;
