import React, { useEffect, useState } from 'react';
import { Coffee, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

interface SupabaseAuthGateProps {
  children: React.ReactNode;
}

const SYNTHETIC_DOMAIN = 'campaignstudio.local';

/**
 * Converts a simple classroom username (e.g. "maya.p26") into an internal Supabase auth identifier
 * so students never have to provide a personal or college email address.
 * If a teacher enters a real email containing "@", it is passed through unchanged.
 */
function toAuthIdentifier(rawInput: string): { identifier: string; username: string; error?: string } {
  const cleaned = rawInput.trim().toLowerCase();
  if (!cleaned) {
    return { identifier: '', username: '', error: 'Please enter a username.' };
  }
  if (cleaned.includes('@')) {
    return { identifier: cleaned, username: cleaned.split('@')[0] };
  }
  if (!/^[a-z0-9._-]{3,24}$/.test(cleaned)) {
    return {
      identifier: '',
      username: '',
      error: 'Username must be 3–24 characters using letters, numbers, dots, hyphens or underscores (no spaces).',
    };
  }
  return {
    identifier: `${cleaned}@${SYNTHETIC_DOMAIN}`,
    username: cleaned,
  };
}

/**
 * When Supabase credentials are configured in .env.local, requires a real Supabase Auth session
 * using privacy-first usernames (no student email required). In Demo Mode, renders children directly.
 */
export const SupabaseAuthGate: React.FC<SupabaseAuthGateProps> = ({ children }) => {
  const [checking, setChecking] = useState(isSupabaseConfigured);
  const [signedIn, setSignedIn] = useState(!isSupabaseConfigured);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [usernameInput, setUsernameInput] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [joinCode, setJoinCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: 'error' | 'info' } | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSignedIn(Boolean(data.session));
      setChecking(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  if (!isSupabaseConfigured || signedIn) {
    return <>{children}</>;
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2]">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#5F5048]">
          <Loader2 className="h-5 w-5 animate-spin text-[#B85D3B]" />
          Checking Campaign Studio session...
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setMessage(null);

    const parsed = toAuthIdentifier(usernameInput);
    if (parsed.error) {
      setMessage({ text: parsed.error, tone: 'error' });
      return;
    }

    if (password.length < 6) {
      setMessage({ text: 'Password must be at least 6 characters long.', tone: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.identifier,
          password,
        });
        if (error) {
          if (error.message.toLowerCase().includes('email not confirmed')) {
            throw new Error(
              'Account is waiting for email confirmation. Teacher setup tip: turn OFF "Confirm email" in Supabase → Authentication → Providers → Email so username accounts sign in immediately.',
            );
          }
          if (error.message.toLowerCase().includes('invalid login credentials')) {
            throw new Error('Incorrect username or password. Please check and try again.');
          }
          throw error;
        }
      } else {
        const cleanName = displayName.trim() || parsed.username;
        const { data, error } = await supabase.auth.signUp({
          email: parsed.identifier,
          password,
          options: {
            data: {
              full_name: cleanName,
              username: parsed.username,
              role,
            },
          },
        });
        if (error) {
          if (error.message.toLowerCase().includes('already registered')) {
            throw new Error('That username is already taken. Try adding a number (e.g. maya26).');
          }
          throw error;
        }

        if (data.user && data.session) {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: cleanName,
            role,
          });
          if (role === 'student' && joinCode.trim()) {
            await supabase.rpc('join_class_by_code', { p_join_code: joinCode.trim().toUpperCase() });
          }
        } else {
          setMessage({
            text: 'Account created! If you are not signed in automatically, ask your teacher to turn OFF "Confirm email" in Supabase Authentication settings so username accounts work without email.',
            tone: 'info',
          });
        }
      }
    } catch (err) {
      setMessage({
        text: err instanceof Error ? err.message : 'Unable to sign in. Please check your details.',
        tone: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E6DCD2] bg-white p-7 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#B85D3B] text-white">
            <Coffee className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#2C1E18]">Campaign Studio</h1>
            <p className="text-xs font-medium text-[#5F5048]">UK Level 3 BTEC Unit 8 Simulator</p>
          </div>
        </div>

        {/* Privacy-first minimal data notice */}
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#3D6B52]/25 bg-[#3D6B52]/8 px-3.5 py-2.5 text-xs text-[#234533]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#3D6B52]" />
          <p>
            <strong>Privacy-first login:</strong> Students do <strong>not</strong> need a college or personal email address. Choose a simple username and display name only.
          </p>
        </div>

        <div className="mt-5 flex rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setMessage(null);
            }}
            className={`flex-1 rounded-lg py-2 ${mode === 'signin' ? 'bg-[#1E2D45] text-white' : 'text-[#5F5048]'}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setMessage(null);
            }}
            className={`flex-1 rounded-lg py-2 ${mode === 'signup' ? 'bg-[#1E2D45] text-white' : 'text-[#5F5048]'}`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === 'signup' && (
            <>
              <div>
                <label htmlFor="auth-role" className="block text-xs font-bold text-[#2C1E18]">
                  I am a...
                </label>
                <select
                  id="auth-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'student' | 'teacher')}
                  className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm font-medium"
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher / Administrator</option>
                </select>
              </div>

              <div>
                <label htmlFor="auth-display-name" className="block text-xs font-bold text-[#2C1E18]">
                  Display Name (e.g. Maya P.)
                </label>
                <input
                  id="auth-display-name"
                  type="text"
                  required
                  maxLength={40}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="First name and initial is plenty"
                  className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                />
              </div>

              {role === 'student' && (
                <div>
                  <label htmlFor="auth-join-code" className="block text-xs font-bold text-[#2C1E18]">
                    Group Join Code (optional — e.g. GROUP-A-26 or GROUP-B-26)
                  </label>
                  <input
                    id="auth-join-code"
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="Ask your teacher for your Group A or B code"
                    className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm uppercase tracking-wider"
                  />
                </div>
              )}
            </>
          )}

          <div>
            <label htmlFor="auth-username" className="block text-xs font-bold text-[#2C1E18]">
              Username (no email required)
            </label>
            <input
              id="auth-username"
              type="text"
              required
              autoComplete="username"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="e.g. maya.p26"
              className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
            {mode === 'signup' && (
              <p className="mt-1 text-[11px] text-[#5F5048]">
                3–24 characters: letters, numbers, dots (.), hyphens (-) or underscores (_).
              </p>
            )}
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-bold text-[#2C1E18]">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          {message && (
            <div
              role="alert"
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                message.tone === 'error'
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
              }`}
            >
              {message.text}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#B85D3B] py-2.5 text-sm font-semibold text-white hover:bg-[#9E4C2D] disabled:opacity-60"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {mode === 'signin' ? 'Sign In to Campaign Studio' : 'Create Classroom Account'}
          </button>
        </form>
      </div>
    </div>
  );
};
