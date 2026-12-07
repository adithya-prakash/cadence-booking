import React, { useState } from 'react';
import { ArrowRight, LogIn, UserPlus } from 'lucide-react';
import type { HostProfile } from '../types';
import { TIMEZONE_OPTIONS } from '../utils/time';

interface LoginPageProps {
  users: HostProfile[];
  onSignIn: (email: string, password: string) => { ok: boolean; error?: string; user?: HostProfile };
  onQuickSignIn: (userId: string) => void;
  onRegister: (params: {
    name: string;
    username: string;
    email: string;
    password: string;
    role: string;
    bio: string;
    baseTimezone: string;
  }) => { ok: boolean; error?: string; user?: HostProfile };
}

export const LoginPage: React.FC<LoginPageProps> = ({
  users,
  onSignIn,
  onQuickSignIn,
  onRegister,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [error, setError] = useState<string | null>(null);

  // Sign-in fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Sign-up fields
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('');
  const [bio, setBio] = useState('');
  const [baseTimezone, setBaseTimezone] = useState('America/New_York');

  const handleNameChange = (val: string) => {
    setName(val);
    setUsername(
      val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '')
        .slice(0, 24)
    );
  };

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = onSignIn(loginEmail, loginPassword);
    if (!res.ok) {
      setError(res.error || 'Unable to sign in.');
    }
  };

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('Please fill in your name, email, and password.');
      return;
    }
    const res = onRegister({
      name,
      username,
      email,
      password,
      role,
      bio,
      baseTimezone,
    });
    if (!res.ok) {
      setError(res.error || 'Unable to create account.');
    }
  };

  return (
    <div style={{ maxWidth: '520px', margin: '0 auto', padding: '44px 20px 80px' }}>
      <div className="surface-card animate-fade-in" style={{ overflow: 'hidden' }}>
        {/* Header */}
        <div
          style={{
            padding: '28px 28px 20px',
            borderBottom: '1px solid var(--border-hairline)',
          }}
        >
          <div className="eyebrow" style={{ marginBottom: '6px' }}>
            Cadence Account Access
          </div>
          <h1 style={{ fontSize: '28px', lineHeight: 1.15, marginBottom: '16px' }}>
            {mode === 'signin' ? 'Sign in to your calendar' : 'Create your host account'}
          </h1>

          {/* Mode Tabs */}
          <div
            role="tablist"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              border: '1px solid var(--border-hairline)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-subtle)',
              padding: '3px',
              gap: '3px',
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              style={{
                border: 'none',
                borderRadius: '3px',
                padding: '8px 12px',
                fontSize: '13px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                background: mode === 'signin' ? 'var(--bg-surface)' : 'transparent',
                color: mode === 'signin' ? 'var(--ink-primary)' : 'var(--ink-secondary)',
              }}
            >
              <LogIn size={14} />
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              style={{
                border: 'none',
                borderRadius: '3px',
                padding: '8px 12px',
                fontSize: '13px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                background: mode === 'signup' ? 'var(--bg-surface)' : 'transparent',
                color: mode === 'signup' ? 'var(--ink-primary)' : 'var(--ink-secondary)',
              }}
            >
              <UserPlus size={14} />
              Create Account
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '24px 28px 28px' }}>
          {error && (
            <div
              role="alert"
              style={{
                fontSize: '13px',
                color: 'var(--status-danger)',
                background: 'var(--status-danger-bg)',
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                marginBottom: '16px',
              }}
            >
              {error}
            </div>
          )}

          {mode === 'signin' ? (
            <>
              <form
                onSubmit={handleSignInSubmit}
                style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
              >
                <div>
                  <label className="field-label" htmlFor="login-email">
                    Email or Username
                  </label>
                  <input
                    id="login-email"
                    type="text"
                    className="input-field"
                    placeholder="elena@cadence.app or elenavance"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="login-password">
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    className="input-field"
                    placeholder="Enter password (demo)"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ padding: '11px 18px' }}>
                  Sign In
                  <ArrowRight size={15} />
                </button>
              </form>

              {/* Quick Switch / Demo Accounts */}
              <div
                style={{
                  marginTop: '24px',
                  paddingTop: '20px',
                  borderTop: '1px solid var(--border-hairline)',
                }}
              >
                <div className="eyebrow" style={{ marginBottom: '10px' }}>
                  Quick Sign-In · Team Accounts (password: demo)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {users.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onQuickSignIn(u.id)}
                      className="btn"
                      style={{
                        justifyContent: 'space-between',
                        width: '100%',
                        padding: '10px 12px',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span
                          style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '4px',
                            background: 'var(--ink-primary)',
                            color: '#FFFFFF',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontFamily: 'var(--font-serif)',
                            fontSize: '12px',
                          }}
                        >
                          {u.avatarInitials}
                        </span>
                        <span>
                          <span style={{ fontWeight: 600, fontSize: '13.5px', display: 'block' }}>
                            {u.name}
                          </span>
                          <span className="font-mono-tabular" style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                            {u.email} · @{u.username}
                          </span>
                        </span>
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--accent)', fontWeight: 600 }}>
                        Sign in →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <form
              onSubmit={handleSignUpSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label className="field-label" htmlFor="reg-name">
                    Full Name *
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    className="input-field"
                    placeholder="Jordan Lee"
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="reg-username">
                    Booking Handle *
                  </label>
                  <input
                    id="reg-username"
                    type="text"
                    className="input-field font-mono-tabular"
                    placeholder="jordanlee"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label className="field-label" htmlFor="reg-email">
                    Email *
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    className="input-field"
                    placeholder="jordan@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="reg-password">
                    Password *
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    className="input-field"
                    placeholder="Create password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label className="field-label" htmlFor="reg-role">
                    Role / Title
                  </label>
                  <input
                    id="reg-role"
                    type="text"
                    className="input-field"
                    placeholder="Product Engineer"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="reg-tz">
                    Base Timezone
                  </label>
                  <select
                    id="reg-tz"
                    className="input-field font-mono-tabular"
                    style={{ fontSize: '12.5px' }}
                    value={baseTimezone}
                    onChange={(e) => setBaseTimezone(e.target.value)}
                  >
                    {TIMEZONE_OPTIONS.map((tz) => (
                      <option key={tz.id} value={tz.id}>
                        {tz.short} · {tz.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="reg-bio">
                  Short Bio
                </label>
                <textarea
                  id="reg-bio"
                  className="input-field"
                  rows={2}
                  placeholder="Shown on your public booking page..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ padding: '11px 18px', marginTop: '4px' }}>
                Create Account & Open Dashboard
                <ArrowRight size={15} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
