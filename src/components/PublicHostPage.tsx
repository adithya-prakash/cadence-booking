import React from 'react';
import { ArrowUpRight, Clock } from 'lucide-react';
import type { EventType, HostProfile } from '../types';
import { LocationBadge } from './LocationBadge';

interface PublicHostPageProps {
  host: HostProfile;
  allUsers: HostProfile[];
  eventTypes: EventType[];
  onSelectUser: (username: string) => void;
  onSelectEvent: (slug: string) => void;
  onOpenQuickAppoint?: () => void;
}

export const PublicHostPage: React.FC<PublicHostPageProps> = ({
  host,
  allUsers,
  eventTypes,
  onSelectUser,
  onSelectEvent,
  onOpenQuickAppoint,
}) => {
  const activeEvents = eventTypes.filter((e) => e.active);

  return (
    <div
      style={{
        maxWidth: '920px',
        margin: '0 auto',
        padding: '36px 20px 80px',
      }}
    >
      {/* Book Appointment With: User Selector Strip */}
      <div
        style={{
          marginBottom: '28px',
          paddingBottom: '20px',
          borderBottom: '1px solid var(--border-hairline)',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <span className="eyebrow">Book Appointment With</span>
          {onOpenQuickAppoint && (
            <button
              type="button"
              className="btn"
              style={{ padding: '5px 11px', fontSize: '12px', color: 'var(--accent)', borderColor: 'var(--accent-border)' }}
              onClick={onOpenQuickAppoint}
            >
              <Clock size={13} />
              View All Free Slots →
            </button>
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {allUsers.map((u) => {
            const isSelected = u.id === host.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => onSelectUser(u.username)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: isSelected
                    ? '1px solid var(--accent)'
                    : '1px solid var(--border-hairline)',
                  backgroundColor: isSelected ? 'var(--accent-tint)' : 'var(--bg-surface)',
                  color: isSelected ? 'var(--accent)' : 'var(--ink-primary)',
                  fontSize: '13px',
                  fontWeight: isSelected ? 600 : 500,
                  transition: 'all 140ms var(--ease-architectural)',
                }}
              >
                <span
                  style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '3px',
                    backgroundColor: isSelected ? 'var(--accent)' : 'var(--ink-primary)',
                    color: '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--font-serif)',
                    fontSize: '11px',
                  }}
                >
                  {u.avatarInitials}
                </span>
                <span>{u.name}</span>
                <span
                  className="font-mono-tabular"
                  style={{ fontSize: '11px', color: isSelected ? 'var(--accent)' : 'var(--ink-muted)' }}
                >
                  @{u.username}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {/* Host Editorial Header */}
      <header
        style={{
          borderBottom: '1px solid var(--border-hairline)',
          paddingBottom: '36px',
          marginBottom: '36px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '18px',
            flexWrap: 'wrap',
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: '58px',
              height: '58px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--ink-primary)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-serif)',
              fontSize: '22px',
              letterSpacing: '0.02em',
              flexShrink: 0,
            }}
          >
            {host.avatarInitials}
          </div>
          <div>
            <div className="eyebrow" style={{ marginBottom: '4px' }}>
              @{host.username} · {host.role}
            </div>
            <h1
              style={{
                fontSize: 'clamp(28px, 4vw, 38px)',
                lineHeight: 1.12,
              }}
            >
              {host.name}
            </h1>
          </div>
        </div>

        <p
          style={{
            margin: 0,
            maxWidth: '640px',
            color: 'var(--ink-secondary)',
            fontSize: '15.5px',
            lineHeight: 1.6,
          }}
        >
          {host.bio}
        </p>
      </header>

      {/* Section Label */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '18px',
        }}
      >
        <span className="eyebrow">Available Session Formats ({activeEvents.length})</span>
        <span className="eyebrow" style={{ color: 'var(--ink-muted)' }}>
          Select to inspect calendar
        </span>
      </div>

      {/* Event Type Grid */}
      {activeEvents.length === 0 ? (
        <div
          className="surface-card"
          style={{
            padding: '48px 24px',
            textAlign: 'center',
            color: 'var(--ink-secondary)',
          }}
        >
          No active event types are currently accepting bookings.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 380px), 1fr))',
            gap: '16px',
          }}
        >
          {activeEvents.map((evt) => (
            <button
              key={evt.id}
              type="button"
              onClick={() => onSelectEvent(evt.slug)}
              className="event-card-btn"
              style={{
                textAlign: 'left',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-md)',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '20px',
                position: 'relative',
                overflow: 'hidden',
                transition:
                  'border-color 160ms var(--ease-architectural), background-color 160ms var(--ease-architectural)',
              }}
            >
              {/* Top Architectural Accent Rule */}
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
                    marginBottom: '12px',
                  }}
                >
                  <span
                    className="font-mono-tabular"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '12px',
                      fontWeight: 500,
                      padding: '3px 8px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--ink-primary)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <Clock size={12} strokeWidth={1.7} />
                    {evt.durationMinutes} min
                  </span>

                  <ArrowUpRight
                    size={17}
                    strokeWidth={1.6}
                    style={{ color: 'var(--ink-muted)' }}
                  />
                </div>

                <h2
                  style={{
                    fontSize: '21px',
                    lineHeight: 1.25,
                    marginBottom: '8px',
                  }}
                >
                  {evt.title}
                </h2>

                <p
                  style={{
                    margin: 0,
                    fontSize: '14px',
                    color: 'var(--ink-secondary)',
                    lineHeight: 1.55,
                  }}
                >
                  {evt.description}
                </p>
              </div>

              <div
                style={{
                  paddingTop: '14px',
                  borderTop: '1px solid var(--border-hairline)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <LocationBadge location={evt.location} detail={evt.locationDetail} />
                <span
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: 'var(--accent)',
                  }}
                >
                  Book time →
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      <style>{`
        .event-card-btn:hover {
          border-color: var(--ink-primary) !important;
          background-color: #FFFFFF !important;
        }
      `}</style>
    </div>
  );
};
