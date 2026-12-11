import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, User, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ThemeToggle from '../components/common/ThemeToggle';
import AnimatedAnimals from '../components/common/AnimatedAnimals';
import { SketchTooltip } from '../components/common/SketchTooltip';

export default function Login() {
  const { login, register, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const redirectTo = searchParams.get('redirect') || '/dashboard';

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email, password);
        addToast('Welcome back! Ready to sketch', 'success');
      } else {
        if (!name.trim()) {
          setError('Please enter your name');
          addToast('Please enter your name', 'warning');
          setSubmitting(false);
          return;
        }
        await register(name, email, password);
        addToast('Welcome aboard! Sketchbook account created', 'success');
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid credentials—please try again';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sketch-paper relative flex h-screen w-screen items-center justify-center overflow-y-auto px-4 py-10">
      {/* Animated Background Animals */}
      <AnimatedAnimals variant="auth" />

      {/* Top-Right Global Theme Toggle */}
      <div className="fixed top-4 right-4 z-30">
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-[440px] space-y-6">
        {/* Hand-lettered Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="sketch-card mb-3 flex h-14 w-14 items-center justify-center bg-[var(--surface-mint)]">
            <svg className="h-7 w-7 text-[var(--violet)]" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 18 L10 5 L20 19 L4 18 Z"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="15.5" cy="7.5" r="2.5" stroke="var(--coral)" strokeWidth="2.4" />
            </svg>
          </div>

          <div className="relative inline-block">
            <h1 className="text-4xl font-bold tracking-wide">ArchBoard</h1>
            <svg
              className="mx-auto -mt-1 h-3 w-36 text-[var(--teal)]"
              viewBox="0 0 140 12"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 8 Q 40 2, 70 7 T 136 5"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <p className="font-indie mt-1.5 text-base font-bold text-[var(--ink-muted)]">
            {mode === 'login'
              ? 'Open your sketchbook & start designing!'
              : 'Grab a fresh page — create your account'}
          </p>
        </div>

        {/* Irregular Curved Sketchbook Auth Card with Masking Tape */}
        <div className="sketch-card relative p-7 pt-8">
          {/* Decorative Masking Tape */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-3.5 left-1/2 h-6 w-28 -translate-x-1/2 -rotate-2 border-[3px] border-[var(--border-ink)] bg-[var(--marigold)]/80 shadow-[2px_2px_0px_var(--shadow-ink)]"
            style={{ borderRadius: '8px 14px 10px 12px' }}
          />

          {/* Login / Sign Up Mode Toggle */}
          <div className="mb-5 grid grid-cols-2 gap-2.5">
            <SketchTooltip content="Switch to Log In" side="top" className="block w-full">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`sketch-btn w-full py-2 text-sm font-bold ${
                  mode === 'login'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                    : 'bg-[var(--surface-muted)] text-[var(--ink-muted)]'
                }`}
              >
                Log In
              </button>
            </SketchTooltip>
            <SketchTooltip content="Switch to Sign Up" side="top" className="block w-full">
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`sketch-btn w-full py-2 text-sm font-bold ${
                  mode === 'register'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                    : 'bg-[var(--surface-muted)] text-[var(--ink-muted)]'
                }`}
              >
                Sign Up
              </button>
            </SketchTooltip>
          </div>

          {/* Google OAuth Button (UI only) */}
          <SketchTooltip content="Sign in with Google (Coming Soon)" side="top" className="block w-full">
            <button
              type="button"
              className="sketch-btn flex w-full items-center justify-center gap-2.5 bg-[var(--surface)] py-2.5 text-base font-bold text-[var(--ink)] hover:bg-[var(--hover-bg)]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>Sign in with Google</span>
            </button>
          </SketchTooltip>

          {/* Hand-drawn "— or —" divider */}
          <div className="my-5 flex items-center gap-3 text-[var(--ink-muted)]">
            <div className="h-[2.5px] flex-1 rounded-full bg-[var(--border-ink)] opacity-25" />
            <span className="font-indie text-base font-bold">— or —</span>
            <div className="h-[2.5px] flex-1 rounded-full bg-[var(--border-ink)] opacity-25" />
          </div>

          {error && (
            <div
              className="mb-4 border-[3px] border-[var(--coral)] bg-[var(--coral)]/15 px-4 py-2.5 text-xs font-bold text-[var(--coral)]"
              style={{ borderRadius: '20px 34px 18px 30px / 28px 18px 32px 20px' }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block pl-2 text-xs font-bold text-[var(--ink-muted)]">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    required
                    className="sketch-input w-full py-2.5 pr-4 pl-10 text-base font-medium"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block pl-2 text-xs font-bold text-[var(--ink-muted)]">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="sketch-input w-full py-2.5 pr-4 pl-10 text-base font-medium"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block pl-2 text-xs font-bold text-[var(--ink-muted)]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={6}
                  required
                  className="sketch-input w-full py-2.5 pr-4 pl-10 text-base font-medium"
                />
              </div>
            </div>

            <SketchTooltip
              content={mode === 'login' ? 'Sign in to your sketchbook' : 'Create your new account'}
              side="bottom"
              className="block w-full"
            >
              <button
                type="submit"
                disabled={submitting}
                className="sketch-btn mt-2 flex w-full items-center justify-center gap-2 bg-[var(--accent)] py-3 text-base font-bold text-white hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>
                  {submitting
                    ? 'Please wait...'
                    : mode === 'login'
                    ? 'Open Sketchbook'
                    : 'Create Sketchbook'}
                </span>
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </SketchTooltip>
          </form>
        </div>
      </div>
    </div>
  );
}
