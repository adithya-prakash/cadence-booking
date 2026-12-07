import React from 'react';
import { Video, Phone, MapPin } from 'lucide-react';
import type { LocationType } from '../types';
import { LOCATION_LABELS } from '../utils/time';

interface LocationBadgeProps {
  location: LocationType;
  detail?: string;
}

export const LocationBadge: React.FC<LocationBadgeProps> = ({ location, detail }) => {
  const Icon =
    location === 'phone' ? Phone : location === 'in_person' ? MapPin : Video;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '13px',
        color: 'var(--ink-secondary)',
      }}
    >
      <Icon size={14} strokeWidth={1.6} />
      <span>{detail || LOCATION_LABELS[location]}</span>
    </span>
  );
};
