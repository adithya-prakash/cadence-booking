import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Globe,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import type { Booking, EventType, HostProfile, LocationType, WeeklyAvailability } from '../types';
import {
  type AvailableSlot,
  TIMEZONE_OPTIONS,
  downloadIcsFile,
  formatDateKey,
  formatDateLongInZone,
  formatDateShortInZone,
  formatTimeInZone,
  getAvailableSlotsForDate,
  getDatePartsInZone,
  getTimezoneOffsetLabel,
  isDateAvailable,
} from '../utils/time';
import { LocationBadge } from './LocationBadge';
import './BookingFlowPage.css';

interface BookingFlowPageProps {
  host: HostProfile;
  eventType: EventType;
  availability: WeeklyAvailability;
  bookings: Booking[];
  reschedulingBooking?: Booking | null;
  onBackToHost: () => void;
  onCreateBooking: (booking: Booking) => void;
  onCompleteReschedule?: (bookingId: string, startIso: string, endIso: string, timezone: string) => void;
  onCancelBooking: (bookingId: string) => void;
  onNotify: (msg: string) => void;
}

type FlowStage = 'pick' | 'details' | 'confirmed';
type MobilePickSubstep = 'calendar' | 'time';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAY_HEADERS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export const BookingFlowPage: React.FC<BookingFlowPageProps> = ({
  host,
  eventType,
  availability,
  bookings,
  reschedulingBooking,
  onBackToHost,
  onCreateBooking,
  onCompleteReschedule,
  onCancelBooking,
  onNotify,
}) => {
  const [timezone, setTimezone] = useState<string>(
    reschedulingBooking?.timezone || 'America/New_York'
  );
  const [use24h, setUse24h] = useState<boolean>(false);

  const todayParts = useMemo(() => getDatePartsInZone(new Date(), timezone), [timezone]);
  const [viewYear, setViewYear] = useState<number>(todayParts.year);
  const [viewMonth, setViewMonth] = useState<number>(todayParts.month); // 1..12

  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [confirmedSlot, setConfirmedSlot] = useState<AvailableSlot | null>(null);

  const [stage, setStage] = useState<FlowStage>('pick');
  const [mobileSubstep, setMobileSubstep] = useState<MobilePickSubstep>('calendar');

  // Form state
  const [inviteeName, setInviteeName] = useState<string>(reschedulingBooking?.inviteeName || '');
  const [inviteeEmail, setInviteeEmail] = useState<string>(reschedulingBooking?.inviteeEmail || '');
  const [showGuests, setShowGuests] = useState<boolean>((reschedulingBooking?.guests.length ?? 0) > 0);
  const [guests, setGuests] = useState<string[]>(reschedulingBooking?.guests || []);
  const [guestInput, setGuestInput] = useState<string>('');
  const [guestError, setGuestError] = useState<string | null>(null);
  const [locationPref, setLocationPref] = useState<LocationType>(eventType.location);
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [notes, setNotes] = useState<string>(reschedulingBooking?.notes || '');
  const [formError, setFormError] = useState<string | null>(null);

  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  // Exclude the booking being rescheduled from conflict checks
  const effectiveBookings = useMemo(
    () =>
      reschedulingBooking
        ? bookings.filter((b) => b.id !== reschedulingBooking.id)
        : bookings,
    [bookings, reschedulingBooking]
  );

  // Build calendar cells for viewYear / viewMonth
  const calendarDays = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(viewYear, viewMonth - 1, 1)).getUTCDay(); // 0=Sun
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();
    const cells: { day: number | null; key: string; available: boolean; isToday: boolean }[] = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, key: `empty-${i}`, available: false, isToday: false });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = formatDateKey(viewYear, viewMonth, d);
      const isToday =
        viewYear === todayParts.year &&
        viewMonth === todayParts.month &&
        d === todayParts.day;

      const isPastDay =
        viewYear < todayParts.year ||
        (viewYear === todayParts.year && viewMonth < todayParts.month) ||
        (viewYear === todayParts.year && viewMonth === todayParts.month && d < todayParts.day);

      const available =
        !isPastDay &&
        isDateAvailable({
          year: viewYear,
          month: viewMonth,
          day: d,
          inviteeTimezone: timezone,
          hostTimezone: host.baseTimezone,
          availability,
          eventType,
          bookings: effectiveBookings,
        });

      cells.push({ day: d, key: dateKey, available, isToday });
    }
    return cells;
  }, [
    viewYear,
    viewMonth,
    todayParts,
    timezone,
    host.baseTimezone,
    availability,
    eventType,
    effectiveBookings,
  ]);

  // Slots for the selected date
  const availableSlots = useMemo(() => {
    if (!selectedDateKey) return [];
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    return getAvailableSlotsForDate({
      year: y,
      month: m,
      day: d,
      inviteeTimezone: timezone,
      hostTimezone: host.baseTimezone,
      availability,
      eventType,
      bookings: effectiveBookings,
    });
  }, [selectedDateKey, timezone, host.baseTimezone, availability, eventType, effectiveBookings]);

  const handleTimezoneChange = (newTz: string) => {
    setTimezone(newTz);
    setSelectedSlot(null);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDate = (dateKey: string) => {
    setSelectedDateKey(dateKey);
    setSelectedSlot(null);
    setMobileSubstep('time');
  };

  const handleConfirmSlotNext = (slot: AvailableSlot) => {
    setConfirmedSlot(slot);
    if (reschedulingBooking && onCompleteReschedule) {
      onCompleteReschedule(
        reschedulingBooking.id,
        slot.startUtc.toISOString(),
        slot.endUtc.toISOString(),
        timezone
      );
      setConfirmedBooking({
        ...reschedulingBooking,
        startIso: slot.startUtc.toISOString(),
        endIso: slot.endUtc.toISOString(),
        timezone,
        status: 'upcoming',
      });
      setStage('confirmed');
      onNotify('Meeting rescheduled');
      return;
    }
    setStage('details');
  };

  const handleAddGuest = () => {
    const cleaned = guestInput.trim().replace(/,$/, '');
    if (!cleaned) return;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleaned)) {
      setGuestError('Enter a valid email address');
      return;
    }
    if (guests.includes(cleaned)) {
      setGuestError('Guest already added');
      return;
    }
    setGuests((prev) => [...prev, cleaned]);
    setGuestInput('');
    setGuestError(null);
  };

  const handleSubmitBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmedSlot) return;

    if (!inviteeName.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inviteeEmail.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (locationPref === 'phone' && !phoneInput.trim()) {
      setFormError('Please provide a phone number for the call.');
      return;
    }

    setFormError(null);
    const id = `bkg-${Date.now().toString(36)}`;
    const meetingLink =
      locationPref === 'google_meet'
        ? `https://meet.google.com/cad-${id.slice(-4)}-${Math.floor(100 + Math.random() * 899)}`
        : locationPref === 'zoom'
        ? `https://zoom.us/j/${Math.floor(1000000000 + Math.random() * 8999999999)}`
        : locationPref === 'phone'
        ? phoneInput.trim()
        : eventType.locationDetail || '42 Crosby St, Suite 4B, New York';

    const newBooking: Booking = {
      id,
      hostId: host.id,
      eventTypeId: eventType.id,
      eventTitle: eventType.title,
      eventSlug: eventType.slug,
      durationMinutes: eventType.durationMinutes,
      location: locationPref,
      startIso: confirmedSlot.startUtc.toISOString(),
      endIso: confirmedSlot.endUtc.toISOString(),
      inviteeName: inviteeName.trim(),
      inviteeEmail: inviteeEmail.trim(),
      guests,
      timezone,
      notes: notes.trim(),
      status: 'upcoming',
      meetingLink,
      createdAtIso: new Date().toISOString(),
    };

    onCreateBooking(newBooking);
    setConfirmedBooking(newBooking);
    setStage('confirmed');
    onNotify('Booking confirmed');
  };

  const selectedDateDisplay = useMemo(() => {
    if (!selectedDateKey || availableSlots.length === 0) {
      if (!selectedDateKey) return '';
      const [y, m, d] = selectedDateKey.split('-').map(Number);
      const approx = new Date(Date.UTC(y, m - 1, d, 12, 0));
      return formatDateShortInZone(approx, 'UTC');
    }
    return formatDateShortInZone(availableSlots[0].startUtc, timezone);
  }, [selectedDateKey, availableSlots, timezone]);

  // Render Confirmation State
  if (stage === 'confirmed' && confirmedBooking) {
    const startDate = new Date(confirmedBooking.startIso);
    const endDate = new Date(confirmedBooking.endIso);
    const isCancelled = confirmedBooking.status === 'cancelled';

    return (
      <div className="booking-shell">
        <div
          className="surface-card animate-fade-in"
          style={{
            maxWidth: '620px',
            margin: '16px auto 0',
            padding: '36px 32px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '18px',
            }}
          >
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: isCancelled ? 'var(--status-danger-bg)' : 'var(--accent)',
                color: isCancelled ? 'var(--status-danger)' : '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isCancelled ? <X size={18} /> : <Check size={18} />}
            </div>
            <div>
              <div className="eyebrow">
                {isCancelled ? 'Booking Cancelled' : 'Invitation Confirmed'}
              </div>
              <h1 style={{ fontSize: '26px', lineHeight: 1.2 }}>
                {isCancelled ? 'This meeting has been cancelled' : 'You are scheduled'}
              </h1>
            </div>
          </div>

          <p style={{ color: 'var(--ink-secondary)', margin: '0 0 24px', fontSize: '14.5px' }}>
            {isCancelled
              ? `A cancellation notice has been recorded for ${confirmedBooking.inviteeEmail}.`
              : `A calendar invitation has been prepared for ${confirmedBooking.inviteeEmail} with ${host.name}.`}
          </p>

          <div
            style={{
              border: '1px solid var(--border-hairline)',
              borderRadius: 'var(--radius-md)',
              padding: '20px',
              backgroundColor: 'var(--bg-canvas)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              marginBottom: '24px',
            }}
          >
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '20px', fontWeight: 500 }}>
              {confirmedBooking.eventTitle}
            </div>

            <div
              className="font-mono-tabular"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13.5px',
                color: 'var(--ink-primary)',
              }}
            >
              <CalendarIcon size={15} strokeWidth={1.6} />
              <span>
                {formatDateLongInZone(startDate, confirmedBooking.timezone)} ·{' '}
                {formatTimeInZone(startDate, confirmedBooking.timezone, use24h)} –{' '}
                {formatTimeInZone(endDate, confirmedBooking.timezone, use24h)}
              </span>
            </div>

            <div
              className="font-mono-tabular"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                color: 'var(--ink-secondary)',
              }}
            >
              <Globe size={15} strokeWidth={1.6} />
              <span>
                {confirmedBooking.timezone} ({getTimezoneOffsetLabel(confirmedBooking.timezone, startDate)})
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <LocationBadge
                location={confirmedBooking.location}
                detail={
                  confirmedBooking.meetingLink && confirmedBooking.location !== 'in_person'
                    ? `${confirmedBooking.meetingLink}`
                    : confirmedBooking.meetingLink
                }
              />
            </div>

            {confirmedBooking.guests.length > 0 && (
              <div style={{ fontSize: '13px', color: 'var(--ink-secondary)' }}>
                <strong style={{ color: 'var(--ink-primary)' }}>Guests:</strong>{' '}
                {confirmedBooking.guests.join(', ')}
              </div>
            )}

            {confirmedBooking.notes && (
              <div
                style={{
                  fontSize: '13.5px',
                  color: 'var(--ink-secondary)',
                  borderTop: '1px solid var(--border-hairline)',
                  paddingTop: '10px',
                  marginTop: '4px',
                }}
              >
                <strong style={{ color: 'var(--ink-primary)' }}>Notes:</strong>{' '}
                {confirmedBooking.notes}
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {!isCancelled && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    downloadIcsFile(confirmedBooking, host);
                    onNotify('Downloaded .ics calendar invite');
                  }}
                >
                  <Download size={15} />
                  Add to Calendar (.ics)
                </button>
              )}

              {!isCancelled && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setStage('pick');
                    setMobileSubstep('calendar');
                    setSelectedSlot(null);
                  }}
                >
                  <RefreshCw size={14} />
                  Reschedule
                </button>
              )}

              {!isCancelled && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    onCancelBooking(confirmedBooking.id);
                    setConfirmedBooking({ ...confirmedBooking, status: 'cancelled' });
                    onNotify('Booking cancelled');
                  }}
                >
                  Cancel Booking
                </button>
              )}
            </div>

            <button type="button" className="btn btn-ghost" onClick={onBackToHost}>
              Back to @{host.username}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Render Details Form Stage
  if (stage === 'details' && confirmedSlot) {
    return (
      <div className="booking-shell">
        <div className="mobile-sticky-bar">
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: '4px 8px' }}
            onClick={() => setStage('pick')}
          >
            <ArrowLeft size={15} />
            Back to Times
          </button>
          <span className="eyebrow">Step 3 of 3 · Details</span>
        </div>

        <div className="booking-card animate-fade-in">
          {/* Left Summary Pane */}
          <aside className="booking-pane-left">
            <div>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '4px 0', marginBottom: '20px' }}
                onClick={() => setStage('pick')}
              >
                <ArrowLeft size={15} />
                Change date & time
              </button>

              <div className="eyebrow" style={{ marginBottom: '6px' }}>
                {host.name}
              </div>
              <h1 style={{ fontSize: '24px', lineHeight: 1.2, marginBottom: '16px' }}>
                {eventType.title}
              </h1>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div
                  className="font-mono-tabular"
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--ink-secondary)' }}
                >
                  <Clock size={15} strokeWidth={1.6} />
                  <span>{eventType.durationMinutes} min</span>
                </div>
                <LocationBadge location={eventType.location} detail={eventType.locationDetail} />
                <div
                  className="font-mono-tabular"
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                    fontSize: '13px',
                    color: 'var(--accent)',
                    fontWeight: 500,
                    marginTop: '6px',
                  }}
                >
                  <CalendarIcon size={15} strokeWidth={1.6} style={{ marginTop: '2px', flexShrink: 0 }} />
                  <span>
                    {formatTimeInZone(confirmedSlot.startUtc, timezone, use24h)} –{' '}
                    {formatTimeInZone(confirmedSlot.endUtc, timezone, use24h)}
                    <br />
                    {formatDateLongInZone(confirmedSlot.startUtc, timezone)}
                  </span>
                </div>
                <div
                  className="font-mono-tabular"
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: 'var(--ink-secondary)' }}
                >
                  <Globe size={14} strokeWidth={1.6} />
                  <span>
                    {timezone} ({getTimezoneOffsetLabel(timezone, confirmedSlot.startUtc)})
                  </span>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Form Pane */}
          <section className="booking-pane-center" style={{ maxWidth: '560px' }}>
            <h2 style={{ fontSize: '22px', marginBottom: '20px' }}>Enter Details</h2>

            <form onSubmit={handleSubmitBooking} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label className="field-label" htmlFor="invitee-name">
                  Name *
                </label>
                <input
                  id="invitee-name"
                  type="text"
                  className="input-field"
                  placeholder="Alex Rivera"
                  value={inviteeName}
                  onChange={(e) => setInviteeName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="field-label" htmlFor="invitee-email">
                  Email *
                </label>
                <input
                  id="invitee-email"
                  type="email"
                  className="input-field"
                  placeholder="alex@company.com"
                  value={inviteeEmail}
                  onChange={(e) => setInviteeEmail(e.target.value)}
                  required
                />
              </div>

              {/* Add Guests */}
              <div>
                {!showGuests ? (
                  <button
                    type="button"
                    className="btn"
                    style={{ fontSize: '13px', padding: '6px 12px' }}
                    onClick={() => setShowGuests(true)}
                  >
                    <Plus size={14} />
                    Add Guests
                  </button>
                ) : (
                  <div>
                    <label className="field-label" htmlFor="guest-email-input">
                      Guest Emails (optional)
                    </label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        id="guest-email-input"
                        type="email"
                        className="input-field"
                        placeholder="colleague@company.com"
                        value={guestInput}
                        onChange={(e) => {
                          setGuestInput(e.target.value);
                          setGuestError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ',') {
                            e.preventDefault();
                            handleAddGuest();
                          }
                        }}
                      />
                      <button type="button" className="btn" onClick={handleAddGuest}>
                        Add
                      </button>
                    </div>
                    {guestError && (
                      <div style={{ fontSize: '12px', color: 'var(--status-danger)', marginTop: '4px' }}>
                        {guestError}
                      </div>
                    )}
                    {guests.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                        {guests.map((g) => (
                          <span
                            key={g}
                            className="font-mono-tabular"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '12px',
                              padding: '3px 8px',
                              background: 'var(--bg-subtle)',
                              border: '1px solid var(--border-hairline)',
                              borderRadius: 'var(--radius-sm)',
                            }}
                          >
                            {g}
                            <button
                              type="button"
                              aria-label={`Remove ${g}`}
                              onClick={() => setGuests((prev) => prev.filter((item) => item !== g))}
                              style={{
                                border: 'none',
                                background: 'transparent',
                                padding: 0,
                                display: 'inline-flex',
                                color: 'var(--ink-secondary)',
                              }}
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Meeting Location Preference */}
              <div>
                <label className="field-label" htmlFor="location-pref">
                  Location / Meeting Preference
                </label>
                <select
                  id="location-pref"
                  className="input-field"
                  value={locationPref}
                  onChange={(e) => setLocationPref(e.target.value as LocationType)}
                >
                  <option value="google_meet">Google Meet (Auto-generated link)</option>
                  <option value="zoom">Zoom Video (Auto-generated link)</option>
                  <option value="phone">Phone Call (Provide your number)</option>
                  <option value="in_person">In-Person ({eventType.locationDetail || 'SoHo Studio, NY'})</option>
                </select>
              </div>

              {locationPref === 'phone' && (
                <div>
                  <label className="field-label" htmlFor="phone-number">
                    Phone Number *
                  </label>
                  <input
                    id="phone-number"
                    type="tel"
                    className="input-field font-mono-tabular"
                    placeholder="+1 (555) 234-5678"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    required
                  />
                </div>
              )}

              {/* Custom Intake Question */}
              <div>
                <label className="field-label" htmlFor="intake-notes">
                  {eventType.intakeQuestion}
                </label>
                <textarea
                  id="intake-notes"
                  className="input-field"
                  rows={3}
                  placeholder="Share context, links, or agenda items..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {formError && (
                <div
                  style={{
                    fontSize: '13px',
                    color: 'var(--status-danger)',
                    background: 'var(--status-danger-bg)',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  {formError}
                </div>
              )}

              <div style={{ paddingTop: '6px' }}>
                <button type="submit" className="btn btn-primary" style={{ padding: '11px 22px' }}>
                  Schedule Event
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    );
  }

  // Render Date & Time Picker Stage
  return (
    <div className="booking-shell">
      {/* Mobile Sticky Breadcrumb */}
      <div className="mobile-sticky-bar">
        <button
          type="button"
          className="btn btn-ghost"
          style={{ padding: '4px 8px' }}
          onClick={() => {
            if (mobileSubstep === 'time') {
              setMobileSubstep('calendar');
            } else {
              onBackToHost();
            }
          }}
        >
          <ArrowLeft size={15} />
          {mobileSubstep === 'time' ? 'Calendar' : 'All Events'}
        </button>
        <span className="eyebrow">
          {mobileSubstep === 'time' ? 'Step 2 of 3 · Select Time' : 'Step 1 of 3 · Select Date'}
        </span>
      </div>

      <div className={`booking-card ${selectedDateKey ? 'has-time-pane' : ''}`}>
        {/* Left Pane: Event Info & Timezone */}
        <aside className={`booking-pane-left ${mobileSubstep === 'time' ? 'mobile-hidden' : ''}`}>
          <div>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '4px 0', marginBottom: '20px' }}
              onClick={onBackToHost}
            >
              <ArrowLeft size={15} />
              All Event Types
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--ink-primary)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--font-serif)',
                  fontSize: '13px',
                }}
              >
                {host.avatarInitials}
              </div>
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 600 }}>{host.name}</div>
                <div className="eyebrow" style={{ fontSize: '10px' }}>{host.role}</div>
              </div>
            </div>

            {reschedulingBooking && (
              <div
                style={{
                  fontSize: '12px',
                  padding: '6px 10px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--status-warning-bg)',
                  color: 'var(--status-warning)',
                  marginBottom: '12px',
                  fontWeight: 500,
                }}
              >
                Rescheduling for {reschedulingBooking.inviteeName}
              </div>
            )}

            <h1 style={{ fontSize: '25px', lineHeight: 1.2, marginBottom: '14px' }}>
              {eventType.title}
            </h1>

            <p style={{ fontSize: '13.5px', color: 'var(--ink-secondary)', margin: '0 0 18px' }}>
              {eventType.description}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div
                className="font-mono-tabular"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '13px',
                  color: 'var(--ink-primary)',
                }}
              >
                <Clock size={15} strokeWidth={1.6} />
                <span>{eventType.durationMinutes} min</span>
              </div>
              <LocationBadge location={eventType.location} detail={eventType.locationDetail} />
            </div>
          </div>

          {/* Timezone Selector */}
          <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: '16px' }}>
            <label
              htmlFor="tz-select"
              className="field-label"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Globe size={12} />
              Timezone
            </label>
            <select
              id="tz-select"
              className="input-field font-mono-tabular"
              style={{ fontSize: '12.5px' }}
              value={timezone}
              onChange={(e) => handleTimezoneChange(e.target.value)}
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz.id} value={tz.id}>
                  {tz.short} · {tz.label} ({getTimezoneOffsetLabel(tz.id)})
                </option>
              ))}
            </select>
            <div
              className="font-mono-tabular"
              style={{ fontSize: '11.5px', color: 'var(--ink-muted)', marginTop: '6px' }}
            >
              Current time: {formatTimeInZone(new Date(), timezone, use24h)}
            </div>
          </div>
        </aside>

        {/* Center Pane: Monthly Calendar */}
        <section className={`booking-pane-center ${mobileSubstep === 'time' ? 'mobile-hidden' : ''}`}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '20px',
            }}
          >
            <h2 style={{ fontSize: '20px' }}>
              {MONTH_NAMES[viewMonth - 1]}{' '}
              <span className="font-mono-tabular" style={{ fontSize: '17px', color: 'var(--ink-secondary)' }}>
                {viewYear}
              </span>
            </h2>

            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                aria-label="Previous month"
                className="btn"
                style={{ padding: '7px 9px' }}
                onClick={handlePrevMonth}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                aria-label="Next month"
                className="btn"
                style={{ padding: '7px 9px' }}
                onClick={handleNextMonth}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="calendar-grid" style={{ marginBottom: '8px' }}>
            {WEEKDAY_HEADERS.map((w) => (
              <div
                key={w}
                className="eyebrow"
                style={{ textAlign: 'center', fontSize: '10.5px', padding: '4px 0' }}
              >
                {w}
              </div>
            ))}
          </div>

          {/* Calendar Cells */}
          <div className="calendar-grid">
            {calendarDays.map((cell) => {
              if (cell.day === null) {
                return <div key={cell.key} />;
              }
              const isSelected = selectedDateKey === cell.key;
              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={!cell.available}
                  onClick={() => handleSelectDate(cell.key)}
                  aria-label={`${MONTH_NAMES[viewMonth - 1]} ${cell.day}, ${viewYear}`}
                  aria-pressed={isSelected}
                  className={`calendar-day-btn ${cell.available ? 'is-available' : ''} ${
                    isSelected ? 'is-selected' : ''
                  }`}
                >
                  <span>{cell.day}</span>
                  {cell.isToday && <span className="today-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Pane: Time Slots (slides in when date is selected) */}
        {selectedDateKey && (
          <aside
            className={`booking-pane-right animate-slide-in ${
              mobileSubstep !== 'time' ? 'mobile-hidden' : ''
            }`}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <div>
                <div className="eyebrow" style={{ fontSize: '10px' }}>Available Times</div>
                <div style={{ fontSize: '15px', fontWeight: 600 }}>{selectedDateDisplay}</div>
              </div>

              {/* 12h / 24h Toggle */}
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
                    fontSize: '11px',
                    padding: '4px 8px',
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
                    fontSize: '11px',
                    padding: '4px 8px',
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

            {availableSlots.length === 0 ? (
              <div
                style={{
                  marginTop: '24px',
                  fontSize: '13.5px',
                  color: 'var(--ink-secondary)',
                }}
              >
                No open slots remain on this date in {timezone}.
              </div>
            ) : (
              <div className="slot-list">
                {availableSlots.map((slot) => {
                  const isActive = selectedSlot?.utcIso === slot.utcIso;
                  const label = use24h ? slot.label24 : slot.label12;

                  return (
                    <div key={slot.utcIso} className="slot-row">
                      <button
                        type="button"
                        className={`slot-btn ${isActive ? 'is-active' : ''}`}
                        onClick={() => setSelectedSlot(slot)}
                      >
                        {label}
                      </button>
                      {isActive && (
                        <button
                          type="button"
                          className="slot-next-btn animate-fade-in"
                          onClick={() => handleConfirmSlotNext(slot)}
                        >
                          Next
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
};
