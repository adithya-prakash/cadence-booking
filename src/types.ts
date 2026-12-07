export type LocationType = 'google_meet' | 'zoom' | 'phone' | 'in_person';

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface TimeRange {
  start: string; // "HH:MM" 24h in host baseTimezone
  end: string;   // "HH:MM" 24h in host baseTimezone
}

export interface DayAvailability {
  enabled: boolean;
  ranges: TimeRange[];
}

export type WeeklyAvailability = Record<DayKey, DayAvailability>;

export interface EventType {
  id: string;
  hostId: string;
  slug: string;
  title: string;
  description: string;
  durationMinutes: number;
  location: LocationType;
  locationDetail?: string;
  accentColor: string;
  active: boolean;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  minNoticeHours: number;
  intakeQuestion: string;
}

export type BookingStatus = 'upcoming' | 'pending' | 'past' | 'cancelled';

export interface Booking {
  id: string;
  hostId: string;
  eventTypeId: string;
  eventTitle: string;
  eventSlug: string;
  durationMinutes: number;
  location: LocationType;
  startIso: string;
  endIso: string;
  inviteeName: string;
  inviteeEmail: string;
  guests: string[];
  timezone: string;
  notes: string;
  status: BookingStatus;
  meetingLink: string;
  createdAtIso: string;
}

export interface HostProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  password: string;
  role: string;
  bio: string;
  avatarInitials: string;
  baseTimezone: string;
}

export interface AppState {
  users: HostProfile[];
  currentUserId: string | null;
  eventTypes: EventType[];
  availabilities: Record<string, WeeklyAvailability>;
  bookings: Booking[];
}
