import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Plus,
  RefreshCw,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type {
  Booking,
  BookingStatus,
  DayKey,
  EventType,
  HostProfile,
  WeeklyAvailability,
} from '../types';
import {
  DAY_ORDER,
  formatDateLongInZone,
  formatHHMMDisplay,
  formatTimeInZone,
  getTimezoneOffsetLabel,
  minutesToHHMM,
} from '../utils/time';
import { LocationBadge } from './LocationBadge';
import { EventEditorModal } from './EventEditorModal';

interface DashboardPageProps {
  host: HostProfile;
  eventTypes: EventType[];
  availability: WeeklyAvailability;
  bookings: Booking[];
  onToggleEventActive: (eventId: string) => void;
  onUpsertEventType: (eventType: EventType) => void;
  onDeleteEventType: (eventId: string) => void;
  onUpdateAvailability: (availability: WeeklyAvailability) => void;
  onUpdateBookingStatus: (bookingId: string, status: BookingStatus) => void;
  onStartReschedule: (booking: Booking) => void;
  onPreviewEvent: (slug: string) => void;
  onNotify: (msg: string) => void;
}

type DashboardTab = 'events' | 'availability' | 'scheduled';
type BookingFilterTab = 'upcoming' | 'pending' | 'past';

const TIME_OPTIONS: string[] = [];
for (let m = 6 * 60; m <= 22 * 60; m += 30) {
  TIME_OPTIONS.push(minutesToHHMM(m));
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  host,
  eventTypes,
  availability,
  bookings,
  onToggleEventActive,
  onUpsertEventType,
  onDeleteEventType,
  onUpdateAvailability,
  onUpdateBookingStatus,
  onStartReschedule,
  onPreviewEvent,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('events');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventType | null>(null);

  const [bookingFilter, setBookingFilter] = useState<BookingFilterTab>('upcoming');
  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(null);

  const handleCopyLink = (slug: string) => {
    const url = `${window.location.origin}/${host.username}/${slug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    onNotify(`Copied /${host.username}/${slug}`);
  };

  // Availability handlers
  const handleToggleDay = (dayKey: DayKey) => {
    const current = availability[dayKey];
    onUpdateAvailability({
      ...availability,
      [dayKey]: {
        ...current,
        enabled: !current.enabled,
      },
    });
  };

  const handleRangeChange = (
    dayKey: DayKey,
    index: number,
    field: 'start' | 'end',
    value: string
  ) => {
    const day = availability[dayKey];
    const nextRanges = day.ranges.map((r, i) =>
      i === index ? { ...r, [field]: value } : r
    );
    onUpdateAvailability({
      ...availability,
      [dayKey]: { ...day, ranges: nextRanges },
    });
  };

  const handleAddSplitShift = (dayKey: DayKey) => {
    const day = availability[dayKey];
    const lastEnd = day.ranges[day.ranges.length - 1]?.end ?? '12:00';
    const nextStart = lastEnd < '18:00' ? '13:30' : '18:00';
    const nextEnd = nextStart < '17:00' ? '17:00' : '20:00';
    onUpdateAvailability({
      ...availability,
      [dayKey]: {
        ...day,
        enabled: true,
        ranges: [...day.ranges, { start: nextStart, end: nextEnd }],
      },
    });
  };

  const handleRemoveShift = (dayKey: DayKey, index: number) => {
    const day = availability[dayKey];
    if (day.ranges.length <= 1) return;
    onUpdateAvailability({
      ...availability,
      [dayKey]: {
        ...day,
        ranges: day.ranges.filter((_, i) => i !== index),
      },
    });
  };

  const handleCopyTimesToAll = (sourceDayKey: DayKey) => {
    const sourceRanges = availability[sourceDayKey].ranges.map((r) => ({ ...r }));
    const next = { ...availability };
    for (const d of DAY_ORDER) {
      if (next[d.key].enabled) {
        next[d.key] = {
          ...next[d.key],
          ranges: sourceRanges.map((r) => ({ ...r })),
        };
      }
    }
    onUpdateAvailability(next);
    onNotify('Copied hours to all enabled days');
  };

  // Bookings filtering
  const filteredBookings = useMemo(() => {
    const now = Date.now();
    return bookings
      .filter((b) => {
        const startMs = new Date(b.startIso).getTime();
        if (bookingFilter === 'pending') return b.status === 'pending';
        if (bookingFilter === 'past') {
          return b.status === 'past' || b.status === 'cancelled' || (b.status === 'upcoming' && startMs < now);
        }
        return b.status === 'upcoming' && startMs >= now;
      })
      .sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime());
  }, [bookings, bookingFilter]);

  const counts = useMemo(() => {
    const now = Date.now();
    return {
      upcoming: bookings.filter((b) => b.status === 'upcoming' && new Date(b.startIso).getTime() >= now).length,
      pending: bookings.filter((b) => b.status === 'pending').length,
      past: bookings.filter(
        (b) => b.status === 'past' || b.status === 'cancelled' || (b.status === 'upcoming' && new Date(b.startIso).getTime() < now)
      ).length,
    };
  }, [bookings]);

  return (
    <div style={{ maxWidth: '1040px', margin: '0 auto', padding: '36px 20px 80px' }}>
      {/* Dashboard Header */}
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '16px',
          paddingBottom: '24px',
          borderBottom: '1px solid var(--border-hairline)',
          marginBottom: '28px',
        }}
      >
        <div>
          <div className="eyebrow" style={{ marginBottom: '4px' }}>
            Host Workspace · @{host.username}
          </div>
          <h1 style={{ fontSize: '32px', lineHeight: 1.15 }}>Scheduling Dashboard</h1>
        </div>

        {/* Sub-navigation Tabs */}
        <nav
          aria-label="Dashboard sections"
          style={{
            display: 'inline-flex',
            border: '1px solid var(--border-hairline)',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-surface)',
            padding: '3px',
            gap: '2px',
          }}
        >
          {(
            [
              { id: 'events', label: 'Event Types' },
              { id: 'availability', label: 'Availability' },
              { id: 'scheduled', label: `Scheduled (${counts.upcoming + counts.pending})` },
            ] as { id: DashboardTab; label: string }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  border: 'none',
                  borderRadius: '3px',
                  padding: '7px 14px',
                  fontSize: '13px',
                  fontWeight: 600,
                  background: active ? 'var(--ink-primary)' : 'transparent',
                  color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                  transition: 'all 140ms var(--ease-architectural)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* TAB 1: EVENT TYPES MANAGER */}
      {activeTab === 'events' && (
        <section className="animate-fade-in">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '20px',
            }}
          >
            <div>
              <h2 style={{ fontSize: '21px' }}>Event Types</h2>
              <p style={{ margin: '2px 0 0', fontSize: '13.5px', color: 'var(--ink-secondary)' }}>
                Configure bookable formats, buffer rules, and active status.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingEvent(null);
                setEditorOpen(true);
              }}
            >
              <Plus size={15} />
              New Event Type
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 310px), 1fr))',
              gap: '16px',
            }}
          >
            {eventTypes.map((evt) => (
              <div
                key={evt.id}
                className="surface-card"
                style={{
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '16px',
                  position: 'relative',
                  overflow: 'hidden',
                  opacity: evt.active ? 1 : 0.65,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '3px',
                    backgroundColor: evt.accentColor,
                  }}
                />

                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '10px',
                    }}
                  >
                    <span className="font-mono-tabular eyebrow">
                      {evt.durationMinutes} MIN · /{evt.slug}
                    </span>

                    {/* Active Toggle */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={evt.active}
                      aria-label={`Toggle ${evt.title} active`}
                      onClick={() => {
                        onToggleEventActive(evt.id);
                        onNotify(evt.active ? `${evt.title} paused` : `${evt.title} activated`);
                      }}
                      style={{
                        width: '36px',
                        height: '20px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-strong)',
                        backgroundColor: evt.active ? 'var(--accent)' : 'var(--bg-subtle)',
                        position: 'relative',
                        padding: 0,
                        transition: 'background-color 150ms ease',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          top: '2px',
                          left: evt.active ? '18px' : '2px',
                          width: '14px',
                          height: '14px',
                          borderRadius: '50%',
                          backgroundColor: '#FFFFFF',
                          transition: 'left 150ms ease',
                          border: '1px solid rgba(0,0,0,0.1)',
                        }}
                      />
                    </button>
                  </div>

                  <h3 style={{ fontSize: '19px', marginBottom: '6px' }}>{evt.title}</h3>
                  <p style={{ margin: '0 0 12px', fontSize: '13.5px', color: 'var(--ink-secondary)' }}>
                    {evt.description}
                  </p>
                  <LocationBadge location={evt.location} detail={evt.locationDetail} />
                </div>

                <div
                  style={{
                    paddingTop: '14px',
                    borderTop: '1px solid var(--border-hairline)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '6px 10px', fontSize: '12.5px' }}
                    onClick={() => handleCopyLink(evt.slug)}
                  >
                    <Copy size={13} />
                    Copy link
                  </button>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '6px 9px', fontSize: '12.5px' }}
                      onClick={() => onPreviewEvent(evt.slug)}
                      title="Open booking page"
                    >
                      <ExternalLink size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn"
                      style={{ padding: '6px 10px', fontSize: '12.5px' }}
                      onClick={() => {
                        setEditingEvent(evt);
                        setEditorOpen(true);
                      }}
                    >
                      <Edit3 size={13} />
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 2: AVAILABILITY & WORKING HOURS */}
      {activeTab === 'availability' && (
        <section className="animate-fade-in">
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '20px',
            }}
          >
            <div>
              <h2 style={{ fontSize: '21px' }}>Weekly Working Hours</h2>
              <p style={{ margin: '2px 0 0', fontSize: '13.5px', color: 'var(--ink-secondary)' }}>
                Base timezone:{' '}
                <span className="font-mono-tabular" style={{ color: 'var(--ink-primary)', fontWeight: 500 }}>
                  {host.baseTimezone} ({getTimezoneOffsetLabel(host.baseTimezone)})
                </span>
              </p>
            </div>
          </div>

          <div className="surface-card" style={{ overflow: 'hidden' }}>
            {DAY_ORDER.map((day, idx) => {
              const config = availability[day.key];
              return (
                <div
                  key={day.key}
                  style={{
                    padding: '16px 20px',
                    borderBottom:
                      idx < DAY_ORDER.length - 1 ? '1px solid var(--border-hairline)' : 'none',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: '14px',
                  }}
                >
                  {/* Day Checkbox & Label */}
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      minWidth: '140px',
                      paddingTop: '6px',
                      cursor: 'pointer',
                      fontWeight: 600,
                      fontSize: '14px',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={config.enabled}
                      onChange={() => handleToggleDay(day.key)}
                      style={{
                        width: '16px',
                        height: '16px',
                        accentColor: 'var(--accent)',
                        cursor: 'pointer',
                      }}
                    />
                    <span>{day.label}</span>
                  </label>

                  {/* Ranges or Unavailable */}
                  {!config.enabled ? (
                    <div
                      style={{
                        flex: 1,
                        paddingTop: '6px',
                        fontSize: '13.5px',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      Unavailable
                    </div>
                  ) : (
                    <div
                      style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      {config.ranges.map((range, rIdx) => (
                        <div
                          key={rIdx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '8px',
                          }}
                        >
                          <select
                            aria-label={`${day.label} shift ${rIdx + 1} start`}
                            className="input-field font-mono-tabular"
                            style={{ width: 'auto', minWidth: '122px', fontSize: '13px' }}
                            value={range.start}
                            onChange={(e) =>
                              handleRangeChange(day.key, rIdx, 'start', e.target.value)
                            }
                          >
                            {TIME_OPTIONS.map((t) => (
                              <option key={t} value={t}>
                                {formatHHMMDisplay(t)}
                              </option>
                            ))}
                          </select>

                          <span style={{ color: 'var(--ink-muted)' }}>–</span>

                          <select
                            aria-label={`${day.label} shift ${rIdx + 1} end`}
                            className="input-field font-mono-tabular"
                            style={{ width: 'auto', minWidth: '122px', fontSize: '13px' }}
                            value={range.end}
                            onChange={(e) =>
                              handleRangeChange(day.key, rIdx, 'end', e.target.value)
                            }
                          >
                            {TIME_OPTIONS.map((t) => (
                              <option key={t} value={t}>
                                {formatHHMMDisplay(t)}
                              </option>
                            ))}
                          </select>

                          {config.ranges.length > 1 && (
                            <button
                              type="button"
                              aria-label="Remove shift"
                              className="btn btn-ghost"
                              style={{ padding: '6px' }}
                              onClick={() => handleRemoveShift(day.key, rIdx)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}

                          {rIdx === 0 && (
                            <button
                              type="button"
                              aria-label={`Add split shift for ${day.label}`}
                              className="btn"
                              style={{ padding: '6px 9px' }}
                              onClick={() => handleAddSplitShift(day.key)}
                              title="Add split shift"
                            >
                              <Plus size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Copy Times Quick Action */}
                  {config.enabled && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ fontSize: '12px', padding: '6px 10px' }}
                      onClick={() => handleCopyTimesToAll(day.key)}
                    >
                      <Copy size={13} />
                      Copy times to all
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: SCHEDULED EVENTS VIEW */}
      {activeTab === 'scheduled' && (
        <section className="animate-fade-in">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '18px',
            }}
          >
            <div>
              <h2 style={{ fontSize: '21px' }}>Scheduled Events</h2>
              <p style={{ margin: '2px 0 0', fontSize: '13.5px', color: 'var(--ink-secondary)' }}>
                Inspect invitee notes, approve pending requests, or reschedule sessions.
              </p>
            </div>

            <div
              role="tablist"
              style={{
                display: 'inline-flex',
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface)',
                padding: '3px',
                gap: '2px',
              }}
            >
              {(
                [
                  { id: 'upcoming', label: `Upcoming (${counts.upcoming})` },
                  { id: 'pending', label: `Pending (${counts.pending})` },
                  { id: 'past', label: `Past (${counts.past})` },
                ] as { id: BookingFilterTab; label: string }[]
              ).map((f) => {
                const active = bookingFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setBookingFilter(f.id)}
                    style={{
                      border: 'none',
                      borderRadius: '3px',
                      padding: '6px 12px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      background: active ? 'var(--bg-subtle)' : 'transparent',
                      color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div
              className="surface-card"
              style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--ink-secondary)' }}
            >
              No {bookingFilter} meetings found.
            </div>
          ) : (
            <div className="surface-card" style={{ overflow: 'hidden' }}>
              {filteredBookings.map((b, idx) => {
                const isExpanded = expandedBookingId === b.id;
                const startDate = new Date(b.startIso);
                const endDate = new Date(b.endIso);
                const isCancelled = b.status === 'cancelled';

                return (
                  <div
                    key={b.id}
                    style={{
                      borderBottom:
                        idx < filteredBookings.length - 1
                          ? '1px solid var(--border-hairline)'
                          : 'none',
                    }}
                  >
                    {/* Summary Row */}
                    <button
                      type="button"
                      onClick={() => setExpandedBookingId(isExpanded ? null : b.id)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        border: 'none',
                        background: isExpanded ? 'var(--bg-canvas)' : 'var(--bg-surface)',
                        padding: '16px 20px',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '14px',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '220px' }}>
                        <div
                          className="font-mono-tabular"
                          style={{
                            fontSize: '12.5px',
                            color: isCancelled ? 'var(--status-danger)' : 'var(--accent)',
                            fontWeight: 600,
                          }}
                        >
                          {formatDateLongInZone(startDate, host.baseTimezone)} ·{' '}
                          {formatTimeInZone(startDate, host.baseTimezone, false)} –{' '}
                          {formatTimeInZone(endDate, host.baseTimezone, false)}
                        </div>
                        <div style={{ fontSize: '15.5px', fontWeight: 600, color: 'var(--ink-primary)' }}>
                          {b.inviteeName}{' '}
                          <span style={{ fontWeight: 400, color: 'var(--ink-secondary)' }}>
                            — {b.eventTitle}
                          </span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span
                          className="eyebrow"
                          style={{
                            padding: '3px 8px',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor:
                              b.status === 'cancelled'
                                ? 'var(--status-danger-bg)'
                                : b.status === 'pending'
                                ? 'var(--status-warning-bg)'
                                : b.status === 'past'
                                ? 'var(--bg-subtle)'
                                : 'var(--accent-tint)',
                            color:
                              b.status === 'cancelled'
                                ? 'var(--status-danger)'
                                : b.status === 'pending'
                                ? 'var(--status-warning)'
                                : b.status === 'past'
                                ? 'var(--ink-secondary)'
                                : 'var(--accent)',
                          }}
                        >
                          {b.status}
                        </span>
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </button>

                    {/* Expanded Details */}
                    {isExpanded && (
                      <div
                        className="animate-fade-in"
                        style={{
                          padding: '16px 20px 20px',
                          backgroundColor: 'var(--bg-canvas)',
                          borderTop: '1px solid var(--border-hairline)',
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                          gap: '16px',
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                            <User size={14} color="var(--ink-secondary)" />
                            <strong>{b.inviteeName}</strong> ({b.inviteeEmail})
                          </div>
                          {b.guests.length > 0 && (
                            <div style={{ color: 'var(--ink-secondary)' }}>
                              <strong>Guests:</strong> {b.guests.join(', ')}
                            </div>
                          )}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                            <Clock size={14} color="var(--ink-secondary)" />
                            <span className="font-mono-tabular">
                              {b.durationMinutes} min · Invitee TZ: {b.timezone}
                            </span>
                          </div>
                          <LocationBadge location={b.location} detail={b.meetingLink} />
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
                          <div>
                            <div className="eyebrow" style={{ marginBottom: '4px' }}>
                              Invitee Notes
                            </div>
                            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--ink-secondary)' }}>
                              {b.notes || 'No notes provided.'}
                            </p>
                          </div>

                          {b.status !== 'cancelled' && b.status !== 'past' && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                              {b.status === 'pending' && (
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  style={{ padding: '6px 12px', fontSize: '12.5px' }}
                                  onClick={() => {
                                    onUpdateBookingStatus(b.id, 'upcoming');
                                    onNotify(`Approved meeting with ${b.inviteeName}`);
                                  }}
                                >
                                  <Check size={13} />
                                  Approve
                                </button>
                              )}

                              <button
                                type="button"
                                className="btn"
                                style={{ padding: '6px 12px', fontSize: '12.5px' }}
                                onClick={() => onStartReschedule(b)}
                              >
                                <RefreshCw size={13} />
                                Reschedule
                              </button>

                              <button
                                type="button"
                                className="btn btn-danger"
                                style={{ padding: '6px 12px', fontSize: '12.5px' }}
                                onClick={() => {
                                  onUpdateBookingStatus(b.id, 'cancelled');
                                  onNotify(`Cancelled meeting with ${b.inviteeName}`);
                                }}
                              >
                                <X size={13} />
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Event Editor Modal/Drawer */}
      {editorOpen && (
        <EventEditorModal
          hostId={host.id}
          initialEvent={editingEvent}
          onClose={() => setEditorOpen(false)}
          onSave={(evt) => {
            onUpsertEventType(evt);
            setEditorOpen(false);
            onNotify(editingEvent ? `Updated ${evt.title}` : `Created ${evt.title}`);
          }}
          onDelete={(id) => {
            onDeleteEventType(id);
            setEditorOpen(false);
            onNotify('Event type deleted');
          }}
        />
      )}
    </div>
  );
};
