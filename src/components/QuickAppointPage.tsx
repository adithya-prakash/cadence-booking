import React, { useMemo, useState } from 'react';
import { Calendar, Check, Clock, Download, Globe, Sparkles, X } from 'lucide-react';
import type { Booking, HostProfile, LocationType, WeeklyAvailability } from '../types';
import { DEFAULT_WEEKLY_AVAILABILITY } from '../data/seed';
import {
  type AvailableSlot,
  TIMEZONE_OPTIONS,
  downloadIcsFile,
  findFreeScheduleForUser,
  formatDateLongInZone,
  formatDateShortInZone,
  formatTimeInZone,
  getTimezoneOffsetLabel,
} from '../utils/time';
import { LocationBadge } from './LocationBadge';

interface QuickAppointPageProps {
  users: HostProfile[];
  availabilities: Record<string, WeeklyAvailability>;
  bookings: Booking[];
  initialHostId?: string;
  currentUser: HostProfile | null;
  onCreateBooking: (booking: Booking) => void;
  onNotify: (msg: string) => void;
}

export const QuickAppointPage: React.FC<QuickAppointPageProps> = ({
  users,
  availabilities,
  bookings,
  initialHostId,
  currentUser,
  onCreateBooking,
  onNotify,
}) => {
  const [selectedHostId, setSelectedHostId] = useState<string>(
    initialHostId || users[0]?.id || ''
  );
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [location, setLocation] = useState<LocationType>('google_meet');
  const [timezone, setTimezone] = useState<string>('America/New_York');
  const [use24h, setUse24h] = useState<boolean>(false);

  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [inviteeName, setInviteeName] = useState<string>(currentUser?.name || '');
  const [inviteeEmail, setInviteeEmail] = useState<string>(currentUser?.email || '');
  const [notes, setNotes] = useState<string>('');
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const selectedHost = users.find((u) => u.id === selectedHostId) ?? users[0];

  // Compute next free slot summary for every user
  const userNextFreeMap = useMemo(() => {
    const map: Record<string, AvailableSlot | null> = {};
    for (const u of users) {
      const avail = availabilities[u.id] ?? DEFAULT_WEEKLY_AVAILABILITY;
      const userBookings = bookings.filter((b) => b.hostId === u.id);
      const schedule = findFreeScheduleForUser({
        host: u,
        availability: avail,
        bookings: userBookings,
        durationMinutes,
        inviteeTimezone: timezone,
        daysAhead: 14,
      });
      map[u.id] = schedule[0]?.slots[0] ?? null;
    }
    return map;
  }, [users, availabilities, bookings, durationMinutes, timezone]);

  // Full 14-day free schedule for the selected user
  const freeSchedule = useMemo(() => {
    if (!selectedHost) return [];
    const avail = availabilities[selectedHost.id] ?? DEFAULT_WEEKLY_AVAILABILITY;
    const hostBookings = bookings.filter((b) => b.hostId === selectedHost.id);
    return findFreeScheduleForUser({
      host: selectedHost,
      availability: avail,
      bookings: hostBookings,
      durationMinutes,
      inviteeTimezone: timezone,
      daysAhead: 14,
    });
  }, [selectedHost, availabilities, bookings, durationMinutes, timezone]);

  const handleConfirmAppoint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHost || !selectedSlot) return;
    if (!inviteeName.trim() || !inviteeEmail.trim()) return;

    const id = `bkg-${Date.now().toString(36)}`;
    const meetingLink =
      location === 'google_meet'
        ? `https://meet.google.com/cad-${id.slice(-4)}-${Math.floor(100 + Math.random() * 899)}`
        : location === 'zoom'
        ? `https://zoom.us/j/${Math.floor(1000000000 + Math.random() * 8999999999)}`
        : location === 'phone'
        ? 'Phone call (Host will dial)'
        : 'In-Person';

    const newBooking: Booking = {
      id,
      hostId: selectedHost.id,
      eventTypeId: 'quick-appoint',
      eventTitle: `${durationMinutes}-Min Direct Appointment`,
      eventSlug: 'direct-appointment',
      durationMinutes,
      location,
      startIso: selectedSlot.startUtc.toISOString(),
      endIso: selectedSlot.endUtc.toISOString(),
      inviteeName: inviteeName.trim(),
      inviteeEmail: inviteeEmail.trim(),
      guests: [],
      timezone,
      notes: notes.trim(),
      status: 'upcoming',
      meetingLink,
      createdAtIso: new Date().toISOString(),
    };

    onCreateBooking(newBooking);
    setConfirmedBooking(newBooking);
    setSelectedSlot(null);
    onNotify(`Appointed ${selectedHost.name}`);
  };

  if (confirmedBooking && selectedHost) {
    const startDate = new Date(confirmedBooking.startIso);
    const endDate = new Date(confirmedBooking.endIso);

    return (
      <div style={{ maxWidth: '640px', margin: '0 auto', padding: '44px 20px 80px' }}>
        <div className="surface-card animate-fade-in" style={{ padding: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--accent)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Check size={18} />
            </div>
            <div>
              <div className="eyebrow">Direct Appointment Confirmed</div>
              <h1 style={{ fontSize: '26px', lineHeight: 1.2 }}>
                Appointed with {selectedHost.name}
              </h1>
            </div>
          </div>

          <div
            style={{
              border: '1px solid var(--border-hairline)',
              borderRadius: 'var(--radius-md)',
              padding: '18px 20px',
              backgroundColor: 'var(--bg-canvas)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              marginBottom: '22px',
            }}
          >
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '20px', fontWeight: 500 }}>
              {confirmedBooking.eventTitle}
            </div>
            <div className="font-mono-tabular" style={{ fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={15} />
              <span>
                {formatDateLongInZone(startDate, confirmedBooking.timezone)} ·{' '}
                {formatTimeInZone(startDate, confirmedBooking.timezone, use24h)} –{' '}
                {formatTimeInZone(endDate, confirmedBooking.timezone, use24h)}
              </span>
            </div>
            <div className="font-mono-tabular" style={{ fontSize: '12.5px', color: 'var(--ink-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Globe size={14} />
              <span>
                {confirmedBooking.timezone} ({getTimezoneOffsetLabel(confirmedBooking.timezone, startDate)})
              </span>
            </div>
            <LocationBadge location={confirmedBooking.location} detail={confirmedBooking.meetingLink} />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                downloadIcsFile(confirmedBooking, selectedHost);
                onNotify('Downloaded .ics calendar invite');
              }}
            >
              <Download size={15} />
              Add to Calendar (.ics)
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setConfirmedBooking(null);
                setNotes('');
              }}
            >
              Appoint Another Slot
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1040px', margin: '0 auto', padding: '36px 20px 80px' }}>
      {/* Header */}
      <header
        style={{
          paddingBottom: '24px',
          borderBottom: '1px solid var(--border-hairline)',
          marginBottom: '28px',
        }}
      >
        <div className="eyebrow" style={{ marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Sparkles size={12} />
          Smart Availability Finder
        </div>
        <h1 style={{ fontSize: 'clamp(26px, 3.5vw, 34px)', lineHeight: 1.15, marginBottom: '8px' }}>
          Appoint a User When They Are Free
        </h1>
        <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '14.5px', maxWidth: '640px' }}>
          Select any team member to inspect their real-time open windows across the next 14 days—automatically
          accounting for their working hours, buffers, and existing appointments.
        </p>
      </header>

      {/* Step 1: Choose User */}
      <section style={{ marginBottom: '28px' }}>
        <div className="eyebrow" style={{ marginBottom: '12px' }}>
          1 · Choose Person ({users.length})
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
            gap: '12px',
          }}
        >
          {users.map((u) => {
            const isSelected = u.id === selectedHost?.id;
            const nextSlot = userNextFreeMap[u.id];
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setSelectedHostId(u.id);
                  setSelectedSlot(null);
                }}
                style={{
                  textAlign: 'left',
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  border: isSelected
                    ? '1px solid var(--accent)'
                    : '1px solid var(--border-hairline)',
                  backgroundColor: isSelected ? 'var(--accent-tint)' : 'var(--bg-surface)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  transition: 'all 140ms var(--ease-architectural)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: isSelected ? 'var(--accent)' : 'var(--ink-primary)',
                      color: '#FFFFFF',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: 'var(--font-serif)',
                      fontSize: '14px',
                      flexShrink: 0,
                    }}
                  >
                    {u.avatarInitials}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '14.5px', color: 'var(--ink-primary)' }}>
                      {u.name}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>{u.role}</div>
                  </div>
                </div>

                <div
                  className="font-mono-tabular"
                  style={{
                    fontSize: '11.5px',
                    paddingTop: '8px',
                    borderTop: '1px solid var(--border-hairline)',
                    color: nextSlot ? 'var(--accent)' : 'var(--ink-muted)',
                    fontWeight: 500,
                  }}
                >
                  {nextSlot
                    ? `Next free: ${formatDateShortInZone(nextSlot.startUtc, timezone)} · ${
                        use24h ? nextSlot.label24 : nextSlot.label12
                      }`
                    : 'No open slots in next 14 days'}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Controls Bar: Duration, Location, Timezone, 12h/24h */}
      <section
        className="surface-card"
        style={{
          padding: '16px 20px',
          marginBottom: '24px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          gap: '16px',
        }}
      >
        <div>
          <label className="field-label" htmlFor="qa-duration">
            Duration
          </label>
          <select
            id="qa-duration"
            className="input-field font-mono-tabular"
            style={{ width: 'auto', minWidth: '130px', fontSize: '13px' }}
            value={durationMinutes}
            onChange={(e) => {
              setDurationMinutes(Number(e.target.value));
              setSelectedSlot(null);
            }}
          >
            <option value={15}>15 minutes</option>
            <option value={30}>30 minutes</option>
            <option value={45}>45 minutes</option>
            <option value={60}>60 minutes</option>
          </select>
        </div>

        <div>
          <label className="field-label" htmlFor="qa-location">
            Location
          </label>
          <select
            id="qa-location"
            className="input-field"
            style={{ width: 'auto', minWidth: '155px', fontSize: '13px' }}
            value={location}
            onChange={(e) => setLocation(e.target.value as LocationType)}
          >
            <option value="google_meet">Google Meet</option>
            <option value="zoom">Zoom Video</option>
            <option value="phone">Phone Call</option>
            <option value="in_person">In-Person</option>
          </select>
        </div>

        <div style={{ flex: 1, minWidth: '210px' }}>
          <label className="field-label" htmlFor="qa-tz">
            Your Timezone
          </label>
          <select
            id="qa-tz"
            className="input-field font-mono-tabular"
            style={{ fontSize: '13px' }}
            value={timezone}
            onChange={(e) => {
              setTimezone(e.target.value);
              setSelectedSlot(null);
            }}
          >
            {TIMEZONE_OPTIONS.map((tz) => (
              <option key={tz.id} value={tz.id}>
                {tz.short} · {tz.label} ({getTimezoneOffsetLabel(tz.id)})
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="field-label">Format</span>
          <div
            role="group"
            aria-label="Time format"
            style={{
              display: 'inline-flex',
              border: '1px solid var(--border-hairline)',
              borderRadius: 'var(--radius-sm)',
              overflow: 'hidden',
            }}
          >
            <button
              type="button"
              onClick={() => setUse24h(false)}
              className="font-mono-tabular"
              style={{
                fontSize: '12px',
                padding: '8px 11px',
                border: 'none',
                background: !use24h ? 'var(--ink-primary)' : 'var(--bg-surface)',
                color: !use24h ? '#FFFFFF' : 'var(--ink-secondary)',
                fontWeight: 600,
              }}
            >
              12h
            </button>
            <button
              type="button"
              onClick={() => setUse24h(true)}
              className="font-mono-tabular"
              style={{
                fontSize: '12px',
                padding: '8px 11px',
                border: 'none',
                background: use24h ? 'var(--ink-primary)' : 'var(--bg-surface)',
                color: use24h ? '#FFFFFF' : 'var(--ink-secondary)',
                fontWeight: 600,
              }}
            >
              24h
            </button>
          </div>
        </div>
      </section>

      {/* Inline Appointment Confirmation Form when a slot is clicked */}
      {selectedSlot && selectedHost && (
        <section
          className="surface-card animate-fade-in"
          style={{
            padding: '24px',
            marginBottom: '24px',
            borderColor: 'var(--accent)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '12px',
              marginBottom: '18px',
            }}
          >
            <div>
              <div className="eyebrow" style={{ color: 'var(--accent)', marginBottom: '4px' }}>
                Confirm Direct Appointment
              </div>
              <h2 style={{ fontSize: '22px' }}>
                {selectedHost.name} · {formatDateLongInZone(selectedSlot.startUtc, timezone)} at{' '}
                <span className="font-mono-tabular">
                  {use24h ? selectedSlot.label24 : selectedSlot.label12}
                </span>
              </h2>
            </div>
            <button
              type="button"
              aria-label="Cancel slot selection"
              className="btn btn-ghost"
              style={{ padding: '6px' }}
              onClick={() => setSelectedSlot(null)}
            >
              <X size={16} />
            </button>
          </div>

          <form
            onSubmit={handleConfirmAppoint}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '14px',
              alignItems: 'end',
            }}
          >
            <div>
              <label className="field-label" htmlFor="qa-name">
                Your Name *
              </label>
              <input
                id="qa-name"
                type="text"
                className="input-field"
                placeholder="Alex Rivera"
                value={inviteeName}
                onChange={(e) => setInviteeName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="field-label" htmlFor="qa-email">
                Your Email *
              </label>
              <input
                id="qa-email"
                type="email"
                className="input-field"
                placeholder="alex@company.com"
                value={inviteeEmail}
                onChange={(e) => setInviteeEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="field-label" htmlFor="qa-notes">
                Topic / Agenda
              </label>
              <input
                id="qa-notes"
                type="text"
                className="input-field"
                placeholder="Quick alignment on Q1 launch..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '10px 16px' }}>
                Appoint {selectedHost.name.split(' ')[0]}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Step 2: Live Free Schedule List */}
      <section>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '14px',
          }}
        >
          <span className="eyebrow">
            2 · {selectedHost?.name}&apos;s Open Windows (Next 14 Days)
          </span>
          <span className="font-mono-tabular eyebrow" style={{ color: 'var(--ink-muted)' }}>
            {freeSchedule.length} available {freeSchedule.length === 1 ? 'day' : 'days'}
          </span>
        </div>

        {freeSchedule.length === 0 ? (
          <div
            className="surface-card"
            style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--ink-secondary)' }}
          >
            {selectedHost?.name} has no free {durationMinutes}-minute slots in the next 14 days.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {freeSchedule.map((day) => (
              <div
                key={day.dateKey}
                className="surface-card"
                style={{ padding: '18px 20px' }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '12px',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '15px' }}>{day.dateLabel}</div>
                  <span
                    className="font-mono-tabular"
                    style={{
                      fontSize: '11.5px',
                      color: 'var(--ink-muted)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <Clock size={12} />
                    {day.slots.length} free {day.slots.length === 1 ? 'slot' : 'slots'}
                  </span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {day.slots.map((slot) => {
                    const isPicked = selectedSlot?.utcIso === slot.utcIso;
                    return (
                      <button
                        key={slot.utcIso}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className="font-mono-tabular"
                        style={{
                          padding: '7px 12px',
                          borderRadius: 'var(--radius-sm)',
                          border: isPicked
                            ? '1px solid var(--accent)'
                            : '1px solid var(--accent-border)',
                          backgroundColor: isPicked ? 'var(--accent)' : 'var(--bg-surface)',
                          color: isPicked ? '#FFFFFF' : 'var(--accent)',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          transition: 'all 140ms var(--ease-architectural)',
                        }}
                      >
                        {use24h ? slot.label24 : slot.label12}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
