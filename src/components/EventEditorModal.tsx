import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { EventType, LocationType } from '../types';

interface EventEditorModalProps {
  hostId: string;
  initialEvent: EventType | null;
  onClose: () => void;
  onSave: (event: EventType) => void;
  onDelete?: (eventId: string) => void;
}

const ACCENT_PALETTE = [
  { label: 'Klein Blue', value: '#002FA7' },
  { label: 'Charcoal Ink', value: '#141413' },
  { label: 'Slate', value: '#5C5B57' },
  { label: 'Forest', value: '#1E5631' },
  { label: 'Vermilion', value: '#D9381E' },
];

export const EventEditorModal: React.FC<EventEditorModalProps> = ({
  hostId,
  initialEvent,
  onClose,
  onSave,
  onDelete,
}) => {
  const isEditing = Boolean(initialEvent);
  const [title, setTitle] = useState(initialEvent?.title ?? '');
  const [slug, setSlug] = useState(initialEvent?.slug ?? '');
  const [description, setDescription] = useState(initialEvent?.description ?? '');
  const [durationMinutes, setDurationMinutes] = useState<number>(initialEvent?.durationMinutes ?? 30);
  const [location, setLocation] = useState<LocationType>(initialEvent?.location ?? 'google_meet');
  const [locationDetail, setLocationDetail] = useState(initialEvent?.locationDetail ?? '');
  const [accentColor, setAccentColor] = useState(initialEvent?.accentColor ?? '#002FA7');
  const [bufferBeforeMinutes, setBufferBeforeMinutes] = useState<number>(
    initialEvent?.bufferBeforeMinutes ?? 5
  );
  const [bufferAfterMinutes, setBufferAfterMinutes] = useState<number>(
    initialEvent?.bufferAfterMinutes ?? 5
  );
  const [minNoticeHours, setMinNoticeHours] = useState<number>(initialEvent?.minNoticeHours ?? 4);
  const [intakeQuestion, setIntakeQuestion] = useState(
    initialEvent?.intakeQuestion ?? 'What would you like to focus on?'
  );

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isEditing) {
      const autoSlug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      setSlug(autoSlug);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const cleanSlug =
      slug.trim() ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

    onSave({
      id: initialEvent?.id ?? `evt-${Date.now().toString(36)}`,
      hostId: initialEvent?.hostId ?? hostId,
      slug: cleanSlug,
      title: title.trim(),
      description: description.trim() || 'Scheduled session.',
      durationMinutes,
      location,
      locationDetail: location === 'in_person' ? locationDetail.trim() || 'SoHo Studio, NY' : undefined,
      accentColor,
      active: initialEvent?.active ?? true,
      bufferBeforeMinutes,
      bufferAfterMinutes,
      minNoticeHours,
      intakeQuestion: intakeQuestion.trim() || 'What would you like to focus on?',
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-editor-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        backgroundColor: 'rgba(20, 20, 19, 0.35)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-slide-in"
        style={{
          width: '100%',
          maxWidth: '480px',
          height: '100%',
          backgroundColor: 'var(--bg-surface)',
          borderLeft: '1px solid var(--border-hairline)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div className="eyebrow">{isEditing ? 'Edit Event Type' : 'New Event Type'}</div>
            <h2 id="event-editor-title" style={{ fontSize: '22px' }}>
              {isEditing ? initialEvent?.title : 'Create Event Type'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close drawer"
            className="btn btn-ghost"
            style={{ padding: '6px' }}
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
          }}
        >
          <div>
            <label className="field-label" htmlFor="evt-title">
              Event Name *
            </label>
            <input
              id="evt-title"
              type="text"
              className="input-field"
              placeholder="e.g., 45-Min Design Critique"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="field-label" htmlFor="evt-slug">
              URL Slug
            </label>
            <input
              id="evt-slug"
              type="text"
              className="input-field font-mono-tabular"
              placeholder="design-critique"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label className="field-label" htmlFor="evt-duration">
                Duration
              </label>
              <select
                id="evt-duration"
                className="input-field font-mono-tabular"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
                <option value={90}>90 minutes</option>
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="evt-location">
                Location
              </label>
              <select
                id="evt-location"
                className="input-field"
                value={location}
                onChange={(e) => setLocation(e.target.value as LocationType)}
              >
                <option value="google_meet">Google Meet</option>
                <option value="zoom">Zoom Video</option>
                <option value="phone">Phone Call</option>
                <option value="in_person">In-Person</option>
              </select>
            </div>
          </div>

          {location === 'in_person' && (
            <div>
              <label className="field-label" htmlFor="evt-location-detail">
                In-Person Address
              </label>
              <input
                id="evt-location-detail"
                type="text"
                className="input-field"
                placeholder="42 Crosby St, Suite 4B, New York"
                value={locationDetail}
                onChange={(e) => setLocationDetail(e.target.value)}
              />
            </div>
          )}

          <div>
            <span className="field-label">Color Accent Tag</span>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {ACCENT_PALETTE.map((c) => {
                const selected = accentColor === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setAccentColor(c.value)}
                    aria-label={c.label}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-sm)',
                      border: selected
                        ? '1px solid var(--ink-primary)'
                        : '1px solid var(--border-hairline)',
                      backgroundColor: selected ? 'var(--bg-subtle)' : 'var(--bg-surface)',
                      fontSize: '12px',
                      fontWeight: selected ? 600 : 400,
                    }}
                  >
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '2px',
                        backgroundColor: c.value,
                      }}
                    />
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="evt-desc">
              Description
            </label>
            <textarea
              id="evt-desc"
              className="input-field"
              rows={2}
              placeholder="Brief overview shown on the booking card..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '10px',
              paddingTop: '8px',
              borderTop: '1px solid var(--border-hairline)',
            }}
          >
            <div>
              <label className="field-label" htmlFor="evt-buf-before">
                Buffer Before
              </label>
              <select
                id="evt-buf-before"
                className="input-field font-mono-tabular"
                value={bufferBeforeMinutes}
                onChange={(e) => setBufferBeforeMinutes(Number(e.target.value))}
              >
                <option value={0}>0 min</option>
                <option value={5}>5 min</option>
                <option value={10}>10 min</option>
                <option value={15}>15 min</option>
                <option value={30}>30 min</option>
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="evt-buf-after">
                Buffer After
              </label>
              <select
                id="evt-buf-after"
                className="input-field font-mono-tabular"
                value={bufferAfterMinutes}
                onChange={(e) => setBufferAfterMinutes(Number(e.target.value))}
              >
                <option value={0}>0 min</option>
                <option value={5}>5 min</option>
                <option value={10}>10 min</option>
                <option value={15}>15 min</option>
                <option value={30}>30 min</option>
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="evt-notice">
                Min Notice
              </label>
              <select
                id="evt-notice"
                className="input-field font-mono-tabular"
                value={minNoticeHours}
                onChange={(e) => setMinNoticeHours(Number(e.target.value))}
              >
                <option value={1}>1 hour</option>
                <option value={2}>2 hours</option>
                <option value={4}>4 hours</option>
                <option value={12}>12 hours</option>
                <option value={24}>24 hours</option>
                <option value={48}>48 hours</option>
              </select>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="evt-intake">
              Intake Question
            </label>
            <input
              id="evt-intake"
              type="text"
              className="input-field"
              value={intakeQuestion}
              onChange={(e) => setIntakeQuestion(e.target.value)}
            />
          </div>

          <div
            style={{
              marginTop: 'auto',
              paddingTop: '16px',
              borderTop: '1px solid var(--border-hairline)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            {isEditing && onDelete && initialEvent ? (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => onDelete(initialEvent.id)}
              >
                <Trash2 size={14} />
                Delete
              </button>
            ) : (
              <span />
            )}

            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="btn" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {isEditing ? 'Save Changes' : 'Create Event'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
