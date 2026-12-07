import React from 'react';
import { Check } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export const Toast: React.FC<ToastProps> = ({ message }) => {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-fade-in"
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '11px 16px',
        backgroundColor: 'var(--ink-primary)',
        color: '#FFFFFF',
        borderRadius: 'var(--radius-sm)',
        fontSize: '13.5px',
        fontWeight: 500,
        border: '1px solid var(--ink-primary)',
      }}
    >
      <Check size={15} strokeWidth={2} />
      <span>{message}</span>
    </div>
  );
};
