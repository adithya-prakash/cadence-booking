import type { Booking, DayKey, EventType, HostProfile, LocationType, WeeklyAvailability } from '../types';

export interface TimezoneOption {
  id: string;
  label: string;
  short: string;
}

export const TIMEZONE_OPTIONS: TimezoneOption[] = [
  { id: 'America/New_York', label: 'Eastern Time — New York', short: 'EST' },
  { id: 'America/Los_Angeles', label: 'Pacific Time — Los Angeles', short: 'PST' },
  { id: 'UTC', label: 'Coordinated Universal Time', short: 'UTC' },
  { id: 'Europe/London', label: 'Greenwich / British Time — London', short: 'GMT' },
  { id: 'Europe/Berlin', label: 'Central European Time — Berlin', short: 'CET' },
  { id: 'Asia/Kolkata', label: 'India Standard Time — Kolkata', short: 'IST' },
  { id: 'Asia/Tokyo', label: 'Japan Standard Time — Tokyo', short: 'JST' },
];

export const LOCATION_LABELS: Record<LocationType, string> = {
  google_meet: 'Google Meet',
  zoom: 'Zoom Video',
  phone: 'Phone Call',
  in_person: 'In-Person',
};

export const DAY_ORDER: { key: DayKey; label: string; short: string; jsDay: number }[] = [
  { key: 'mon', label: 'Monday', short: 'Mon', jsDay: 1 },
  { key: 'tue', label: 'Tuesday', short: 'Tue', jsDay: 2 },
  { key: 'wed', label: 'Wednesday', short: 'Wed', jsDay: 3 },
  { key: 'thu', label: 'Thursday', short: 'Thu', jsDay: 4 },
  { key: 'fri', label: 'Friday', short: 'Fri', jsDay: 5 },
  { key: 'sat', label: 'Saturday', short: 'Sat', jsDay: 6 },
  { key: 'sun', label: 'Sunday', short: 'Sun', jsDay: 0 },
];

const JS_DAY_TO_KEY: Record<number, DayKey> = {
  0: 'sun',
  1: 'mon',
  2: 'tue',
  3: 'wed',
  4: 'thu',
  5: 'fri',
  6: 'sat',
};

export function getTimezoneOffsetLabel(timeZone: string, date: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(date);
    const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
    return tzPart.replace('GMT', 'UTC');
  } catch {
    return 'UTC';
  }
}

export function getDatePartsInZone(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    weekday: 'short',
  });
  const parts = formatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const hour = Number(map.hour === '24' ? '0' : map.hour);
  return {
    year: Number(map.year),
    month: Number(map.month), // 1..12
    day: Number(map.day),
    hour,
    minute: Number(map.minute),
    weekday: map.weekday,
  };
}

/**
 * Converts a wall-clock date/time in `timeZone` to a UTC Date object.
 */
export function zonedTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string
): Date {
  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0));
  const parts = getDatePartsInZone(utcGuess, timeZone);
  const zonedAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, 0, 0);
  const diffMs = zonedAsUtc - utcGuess.getTime();
  return new Date(utcGuess.getTime() - diffMs);
}

export function formatTimeInZone(date: Date, timeZone: string, use24h: boolean): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: use24h ? '2-digit' : 'numeric',
    minute: '2-digit',
    hour12: !use24h,
  }).format(date);
}

export function formatDateLongInZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDateShortInZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToHHMM(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatHHMMDisplay(hhmm: string, use24h: boolean = false): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (use24h) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export interface AvailableSlot {
  utcIso: string;
  startUtc: Date;
  endUtc: Date;
  label12: string;
  label24: string;
}

/**
 * Computes available slots for a given calendar day (year, month, day) in the invitee's `inviteeTimezone`,
 * based on the host's `availability` in `hostTimezone`, event duration/buffers/notice, and existing bookings.
 */
export function getAvailableSlotsForDate(params: {
  year: number;
  month: number;
  day: number;
  inviteeTimezone: string;
  hostTimezone: string;
  availability: WeeklyAvailability;
  eventType: EventType;
  bookings: Booking[];
  now?: Date;
}): AvailableSlot[] {
  const {
    year,
    month,
    day,
    inviteeTimezone,
    hostTimezone,
    availability,
    eventType,
    bookings,
    now = new Date(),
  } = params;

  // Determine the UTC window for the invitee's selected calendar day
  const dayStartUtc = zonedTimeToUtc(year, month, day, 0, 0, inviteeTimezone);
  const dayEndUtc = new Date(dayStartUtc.getTime() + 24 * 60 * 60 * 1000);

  // Check host calendar dates that overlap this UTC window (up to +/- 1 day from invitee's date)
  const candidateHostDates: { y: number; m: number; d: number }[] = [];
  for (const offsetHours of [-24, 0, 24]) {
    const probe = new Date(dayStartUtc.getTime() + offsetHours * 3600 * 1000);
    const p = getDatePartsInZone(probe, hostTimezone);
    if (!candidateHostDates.some((c) => c.y === p.year && c.m === p.month && c.d === p.day)) {
      candidateHostDates.push({ y: p.year, m: p.month, d: p.day });
    }
  }

  const minNoticeCutoff = new Date(now.getTime() + eventType.minNoticeHours * 3600 * 1000);
  const durationMs = eventType.durationMinutes * 60 * 1000;
  const stepMinutes = eventType.durationMinutes <= 15 ? 15 : 30;
  const bufferBeforeMs = eventType.bufferBeforeMinutes * 60 * 1000;
  const bufferAfterMs = eventType.bufferAfterMinutes * 60 * 1000;

  const activeBookings = bookings
    .filter((b) => b.status !== 'cancelled')
    .map((b) => ({
      start: new Date(b.startIso).getTime(),
      end: new Date(b.endIso).getTime(),
    }));

  const slots: AvailableSlot[] = [];
  const seenIso = new Set<string>();

  for (const hd of candidateHostDates) {
    const hostMidday = zonedTimeToUtc(hd.y, hd.m, hd.d, 12, 0, hostTimezone);
    const hostLocalParts = getDatePartsInZone(hostMidday, hostTimezone);
    const weekdayIndex = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(
      hostLocalParts.weekday
    );
    const dayKey = JS_DAY_TO_KEY[weekdayIndex];
    const dayConfig = availability[dayKey];
    if (!dayConfig || !dayConfig.enabled) continue;

    for (const range of dayConfig.ranges) {
      const startMin = parseTimeToMinutes(range.start);
      const endMin = parseTimeToMinutes(range.end);

      for (let m = startMin; m + eventType.durationMinutes <= endMin; m += stepMinutes) {
        const hour = Math.floor(m / 60);
        const minute = m % 60;
        const slotStart = zonedTimeToUtc(hd.y, hd.m, hd.d, hour, minute, hostTimezone);
        const slotEnd = new Date(slotStart.getTime() + durationMs);

        // Must start within the invitee's selected calendar day
        if (slotStart < dayStartUtc || slotStart >= dayEndUtc) continue;

        // Must respect minimum scheduling notice
        if (slotStart < minNoticeCutoff) continue;

        // Must not conflict with existing bookings (including buffers)
        const bufferedStart = slotStart.getTime() - bufferBeforeMs;
        const bufferedEnd = slotEnd.getTime() + bufferAfterMs;
        const hasConflict = activeBookings.some(
          (b) => bufferedStart < b.end && bufferedEnd > b.start
        );
        if (hasConflict) continue;

        const iso = slotStart.toISOString();
        if (seenIso.has(iso)) continue;
        seenIso.add(iso);

        slots.push({
          utcIso: iso,
          startUtc: slotStart,
          endUtc: slotEnd,
          label12: formatTimeInZone(slotStart, inviteeTimezone, false),
          label24: formatTimeInZone(slotStart, inviteeTimezone, true),
        });
      }
    }
  }

  slots.sort((a, b) => a.startUtc.getTime() - b.startUtc.getTime());
  return slots;
}

/**
 * Checks if a calendar day in inviteeTimezone has at least one available slot.
 */
export function isDateAvailable(params: {
  year: number;
  month: number;
  day: number;
  inviteeTimezone: string;
  hostTimezone: string;
  availability: WeeklyAvailability;
  eventType: EventType;
  bookings: Booking[];
  now?: Date;
}): boolean {
  return getAvailableSlotsForDate(params).length > 0;
}

/**
 * Generates an RFC 5545 compliant .ics calendar file string and triggers browser download.
 */
export function generateIcsContent(booking: Booking, host: HostProfile): string {
  const formatIcsDate = (iso: string) =>
    iso.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

  const uid = `${booking.id}@cadence.scheduling`;
  const dtStamp = formatIcsDate(new Date().toISOString());
  const dtStart = formatIcsDate(booking.startIso);
  const dtEnd = formatIcsDate(booking.endIso);
  const locationText = `${LOCATION_LABELS[booking.location]}${booking.meetingLink ? ` (${booking.meetingLink})` : ''}`;
  const descriptionLines = [
    `Host: ${host.name} (${host.role})`,
    `Invitee: ${booking.inviteeName} (${booking.inviteeEmail})`,
    booking.guests.length ? `Guests: ${booking.guests.join(', ')}` : '',
    booking.notes ? `Notes: ${booking.notes}` : '',
    booking.meetingLink ? `Join: ${booking.meetingLink}` : '',
  ]
    .filter(Boolean)
    .join('\\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Cadence Scheduling//Architectural Utility//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${booking.eventTitle} — ${host.name} & ${booking.inviteeName}`,
    `DESCRIPTION:${descriptionLines}`,
    `LOCATION:${locationText}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n');
}

export function downloadIcsFile(booking: Booking, host: HostProfile): void {
  const content = generateIcsContent(booking, host);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${booking.eventSlug}-${booking.startIso.slice(0, 10)}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface FreeDaySchedule {
  dateKey: string;
  dateLabel: string;
  slots: AvailableSlot[];
}

/**
 * Scans the next `daysAhead` calendar days in `inviteeTimezone` and returns
 * every day that has open slots according to the host's availability and existing bookings.
 */
export function findFreeScheduleForUser(params: {
  host: HostProfile;
  availability: WeeklyAvailability;
  bookings: Booking[];
  durationMinutes: number;
  inviteeTimezone: string;
  daysAhead?: number;
  now?: Date;
}): FreeDaySchedule[] {
  const {
    host,
    availability,
    bookings,
    durationMinutes,
    inviteeTimezone,
    daysAhead = 14,
    now = new Date(),
  } = params;

  const syntheticEvent: EventType = {
    id: 'quick-appoint',
    hostId: host.id,
    slug: 'direct-appointment',
    title: `${durationMinutes}-Min Direct Appointment`,
    description: '',
    durationMinutes,
    location: 'google_meet',
    accentColor: '#002FA7',
    active: true,
    bufferBeforeMinutes: 5,
    bufferAfterMinutes: 5,
    minNoticeHours: 1,
    intakeQuestion: '',
  };

  const todayParts = getDatePartsInZone(now, inviteeTimezone);
  const result: FreeDaySchedule[] = [];

  for (let offset = 0; offset < daysAhead; offset++) {
    const probe = new Date(Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day + offset, 12, 0));
    const y = probe.getUTCFullYear();
    const m = probe.getUTCMonth() + 1;
    const d = probe.getUTCDate();

    const slots = getAvailableSlotsForDate({
      year: y,
      month: m,
      day: d,
      inviteeTimezone,
      hostTimezone: host.baseTimezone,
      availability,
      eventType: syntheticEvent,
      bookings,
      now,
    });

    if (slots.length > 0) {
      result.push({
        dateKey: formatDateKey(y, m, d),
        dateLabel: formatDateLongInZone(slots[0].startUtc, inviteeTimezone),
        slots,
      });
    }
  }

  return result;
}

