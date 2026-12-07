import { useState, useEffect, useCallback } from 'react';
import type {
  AppState,
  Booking,
  BookingStatus,
  EventType,
  HostProfile,
  WeeklyAvailability,
} from '../types';
import { DEFAULT_WEEKLY_AVAILABILITY, INITIAL_APP_STATE } from '../data/seed';

const STORAGE_KEY = 'cadence_booking_state_v2';

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_APP_STATE;
    const parsed = JSON.parse(raw) as AppState;
    if (
      !Array.isArray(parsed.users) ||
      !Array.isArray(parsed.eventTypes) ||
      !parsed.availabilities ||
      !Array.isArray(parsed.bookings)
    ) {
      return INITIAL_APP_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_APP_STATE;
  }
}

export function useAppStore() {
  const [state, setState] = useState<AppState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) ?? null;

  const signIn = useCallback(
    (email: string, password: string): { ok: boolean; error?: string; user?: HostProfile } => {
      const normalized = email.trim().toLowerCase();
      const found = state.users.find(
        (u) => u.email.toLowerCase() === normalized || u.username.toLowerCase() === normalized
      );
      if (!found) {
        return { ok: false, error: 'No account found with that email or username.' };
      }
      if (found.password !== password) {
        return { ok: false, error: 'Incorrect password. (Demo accounts use password "demo")' };
      }
      setState((prev) => ({ ...prev, currentUserId: found.id }));
      return { ok: true, user: found };
    },
    [state.users]
  );

  const signInById = useCallback((userId: string) => {
    setState((prev) => ({ ...prev, currentUserId: userId }));
  }, []);

  const signOut = useCallback(() => {
    setState((prev) => ({ ...prev, currentUserId: null }));
  }, []);

  const registerUser = useCallback(
    (params: {
      name: string;
      username: string;
      email: string;
      password: string;
      role: string;
      bio: string;
      baseTimezone: string;
    }): { ok: boolean; error?: string; user?: HostProfile } => {
      const cleanEmail = params.email.trim().toLowerCase();
      const cleanUsername = params.username
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '');

      if (!cleanUsername) {
        return { ok: false, error: 'Please choose a valid username.' };
      }
      if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      if (state.users.some((u) => u.username.toLowerCase() === cleanUsername)) {
        return { ok: false, error: 'That username is already taken.' };
      }

      const initials = params.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('') || 'U';

      const newUserId = `usr-${Date.now().toString(36)}`;
      const newUser: HostProfile = {
        id: newUserId,
        name: params.name.trim(),
        username: cleanUsername,
        email: cleanEmail,
        password: params.password,
        role: params.role.trim() || 'Team Member',
        bio:
          params.bio.trim() ||
          'Select an appointment format below to reserve time on my calendar.',
        avatarInitials: initials,
        baseTimezone: params.baseTimezone,
      };

      const starterEvent: EventType = {
        id: `evt-${Date.now().toString(36)}`,
        hostId: newUserId,
        slug: 'intro-call',
        title: '30-Min Intro Call',
        description: 'General introductory conversation and agenda alignment.',
        durationMinutes: 30,
        location: 'google_meet',
        accentColor: '#002FA7',
        active: true,
        bufferBeforeMinutes: 5,
        bufferAfterMinutes: 5,
        minNoticeHours: 2,
        intakeQuestion: 'What would you like to discuss?',
      };

      setState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        currentUserId: newUserId,
        eventTypes: [...prev.eventTypes, starterEvent],
        availabilities: {
          ...prev.availabilities,
          [newUserId]: JSON.parse(JSON.stringify(DEFAULT_WEEKLY_AVAILABILITY)),
        },
      }));

      return { ok: true, user: newUser };
    },
    [state.users]
  );

  const toggleEventActive = useCallback((eventId: string) => {
    setState((prev) => ({
      ...prev,
      eventTypes: prev.eventTypes.map((evt) =>
        evt.id === eventId ? { ...evt, active: !evt.active } : evt
      ),
    }));
  }, []);

  const upsertEventType = useCallback((eventType: EventType) => {
    setState((prev) => {
      const exists = prev.eventTypes.some((e) => e.id === eventType.id);
      return {
        ...prev,
        eventTypes: exists
          ? prev.eventTypes.map((e) => (e.id === eventType.id ? eventType : e))
          : [...prev.eventTypes, eventType],
      };
    });
  }, []);

  const deleteEventType = useCallback((eventId: string) => {
    setState((prev) => ({
      ...prev,
      eventTypes: prev.eventTypes.filter((e) => e.id !== eventId),
    }));
  }, []);

  const updateAvailability = useCallback((hostId: string, availability: WeeklyAvailability) => {
    setState((prev) => ({
      ...prev,
      availabilities: {
        ...prev.availabilities,
        [hostId]: availability,
      },
    }));
  }, []);

  const addBooking = useCallback((booking: Booking) => {
    setState((prev) => ({
      ...prev,
      bookings: [booking, ...prev.bookings],
    }));
  }, []);

  const updateBookingStatus = useCallback((bookingId: string, status: BookingStatus) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, status } : b
      ),
    }));
  }, []);

  const rescheduleBooking = useCallback(
    (bookingId: string, startIso: string, endIso: string, timezone?: string) => {
      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                startIso,
                endIso,
                timezone: timezone ?? b.timezone,
                status: 'upcoming',
              }
            : b
        ),
      }));
    },
    []
  );

  return {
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
  };
}
