import React, { useState } from 'react';
import { STITCH_HERO_IMAGE_URL } from '../data/defaults';
import { UserSession } from '../types/cricket';

interface LandingViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onLogin: (session: UserSession) => void;
}

export const LandingView: React.FC<LandingViewProps> = ({
  isDark,
  onToggleTheme,
  onLogin,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const completeSession = (session: UserSession, message: string) => {
    setFeedback(message);
    setIsSubmitting(true);
    window.setTimeout(() => {
      onLogin(session);
    }, 450);
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const trimmed = email.trim() || 'virat@clubcricket.in';
    const rawName = trimmed.includes('@') ? trimmed.split('@')[0] : trimmed;
    const formattedName =
      rawName.charAt(0).toUpperCase() + rawName.slice(1).replace(/[._-]+/g, ' ');
    completeSession(
      {
        mode: 'authenticated',
        displayName: formattedName || 'Scorer',
        email: trimmed,
        signedInAt: new Date().toISOString(),
      },
      `Signed in as ${trimmed} — Opening Home Hub.`
    );
  };

  const handleGuest = () => {
    if (isSubmitting) return;
    completeSession(
      {
        mode: 'guest',
        displayName: 'Guest Scorer',
        signedInAt: new Date().toISOString(),
      },
      'Entered as Guest — Live Scoring & Aura Cards unlocked.'
    );
  };

  return (
    <div className="min-h-screen w-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col justify-between">
      <div className="w-full max-w-[430px] lg:max-w-5xl mx-auto px-6 py-6 lg:py-10 flex-1 flex flex-col justify-between gap-6 lg:gap-10">
        {/* Top Brand Header */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                sports_cricket
              </span>
            </div>
            <span className="font-headline text-[18px] leading-[24px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              Crease
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              role="status"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label whitespace-nowrap"
            >
              <span
                className="w-1.5 h-1.5 rounded-full bg-light-secondary dark:bg-dark-on-secondary-container"
                aria-hidden="true"
              />
              <span className="text-[12px] leading-[16px] font-semibold tracking-[0.25px]">
                Gully to Pro
              </span>
            </span>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {isDark ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
          </div>
        </header>

        {/* Main Content: Single column on mobile (matches 390px Stitch), 2-column showcase on desktop */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center my-auto">
          {/* Compact Hero Banner & Headline */}
          <section className="lg:col-span-7 flex flex-col gap-4 lg:gap-6">
            <div className="relative w-full h-40 sm:h-48 lg:h-64 rounded-[8px] overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
              {!imageFailed ? (
                <img
                  src={STITCH_HERO_IMAGE_URL}
                  alt="Sunlit cricket pitch with wooden stumps and crimson leather ball"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-light-surface-container-high via-light-surface-container to-light-secondary-container/40 dark:from-dark-surface-container-high dark:via-dark-surface-container dark:to-dark-secondary-container/25 p-6">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <span
                      className="material-symbols-outlined text-[42px] text-light-primary dark:text-dark-primary"
                      aria-hidden="true"
                    >
                      sports_cricket
                    </span>
                    <span className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
                      Sunlit Pitch · Match Ready
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <h1 className="font-headline text-[32px] leading-[36px] lg:text-[44px] lg:leading-[48px] tracking-[-0.5px] lg:tracking-[-0.75px] font-extrabold text-light-on-surface dark:text-dark-on-surface text-balance">
                Every Ball. Every Rule.
              </h1>
              <p className="font-body text-[14px] leading-[20px] lg:text-[16px] lg:leading-[24px] text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty max-w-xl">
                Score live innings with custom gully rules, instant coin toss, and player aura cards.
              </p>
            </div>

            {/* 3 Concise Value Highlights */}
            <ul className="grid grid-cols-1 gap-2.5 lg:gap-3">
              <li className="flex items-center gap-2.5 text-light-on-surface dark:text-dark-on-surface">
                <span
                  className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary shrink-0"
                  aria-hidden="true"
                >
                  scoreboard
                </span>
                <span className="font-body text-[14px] leading-[20px] lg:text-[15px]">
                  Live striker, bowler economy &amp; ball-by-ball feed
                </span>
              </li>
              <li className="flex items-center gap-2.5 text-light-on-surface dark:text-dark-on-surface">
                <span
                  className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary shrink-0"
                  aria-hidden="true"
                >
                  tune
                </span>
                <span className="font-body text-[14px] leading-[20px] lg:text-[15px]">
                  1 to 11 players per side with custom gully rules
                </span>
              </li>
              <li className="flex items-center gap-2.5 text-light-on-surface dark:text-dark-on-surface">
                <span
                  className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary shrink-0"
                  aria-hidden="true"
                >
                  workspace_premium
                </span>
                <span className="font-body text-[14px] leading-[20px] lg:text-[15px]">
                  Built-in coin toss, team captains &amp; player aura cards
                </span>
              </li>
            </ul>
          </section>

          {/* Inline Auth Sheet */}
          <article className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-6 flex flex-col gap-4">
            <header className="flex flex-col gap-1">
              <h2 className="font-headline text-[22px] leading-[28px] tracking-[-0.2px] font-bold text-light-on-surface dark:text-dark-on-surface">
                Step to the Crease
              </h2>
              <p className="font-body text-[14px] leading-[20px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sign in to sync player scorecards or jump straight in.
              </p>
            </header>

            <form className="flex flex-col gap-4" onSubmit={handleSignIn}>
              <label className="flex flex-col gap-1 w-full">
                <span className="font-label text-[12px] leading-[16px] tracking-[0.25px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Email or phone
                </span>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 pointer-events-none"
                  >
                    mail
                  </span>
                  <input
                    id="email-input"
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="virat@clubcricket.in"
                    inputMode="email"
                    required
                    className="w-full bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline border border-light-outline-variant dark:border-dark-outline-variant focus:border-light-primary dark:focus:border-dark-primary focus:outline-none focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary rounded-[6px] pl-10 pr-3 py-2.5 text-[14px] leading-[20px] font-body transition-colors"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1 w-full">
                <div className="flex items-center justify-between">
                  <span className="font-label text-[12px] leading-[16px] tracking-[0.25px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                    Password
                  </span>
                  <button
                    type="button"
                    onClick={() => setFeedback('Password reset link sent if account exists.')}
                    className="font-label text-[12px] leading-[16px] tracking-[0.25px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer min-h-[28px] px-1"
                  >
                    Forgot?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 pointer-events-none"
                  >
                    lock
                  </span>
                  <input
                    id="password-input"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    placeholder="Enter password"
                    required
                    className="w-full bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline border border-light-outline-variant dark:border-dark-outline-variant focus:border-light-primary dark:focus:border-dark-primary focus:outline-none focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary rounded-[6px] pl-10 pr-11 py-2.5 text-[14px] leading-[20px] font-body transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-[6px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high hover:text-light-on-surface dark:hover:text-dark-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary transition-colors absolute right-0.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </label>

              <footer className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:scale-[0.99] transition-all px-6 py-3 rounded-[6px] font-label text-[14px] leading-[18px] font-semibold cursor-pointer disabled:opacity-70"
                >
                  <span>{isSubmitting ? 'Opening Crease…' : 'Sign In'}</span>
                </button>

                <div className="flex items-center gap-2 py-1">
                  <div className="h-px flex-1 bg-light-outline-variant dark:bg-dark-outline-variant" />
                  <span className="font-label text-[12px] leading-[16px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    or
                  </span>
                  <div className="h-px flex-1 bg-light-outline-variant dark:bg-dark-outline-variant" />
                </div>

                <button
                  type="button"
                  onClick={handleGuest}
                  disabled={isSubmitting}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary transition-colors px-6 py-3 rounded-[6px] font-label text-[14px] leading-[18px] font-semibold cursor-pointer disabled:opacity-70"
                >
                  <span
                    className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary"
                    aria-hidden="true"
                  >
                    person_play
                  </span>
                  <span>Continue as Guest</span>
                </button>
              </footer>
            </form>

            {feedback && (
              <div
                role="status"
                className="rounded-[6px] bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container px-3 py-2 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                  check_circle
                </span>
                <span className="font-label text-[12px] leading-[16px] font-semibold">
                  {feedback}
                </span>
              </div>
            )}
          </article>
        </main>

        {/* Minimal Footer */}
        <footer className="text-center pt-1">
          <p className="font-body text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            New scorer? Guest mode saves your match locally.
          </p>
        </footer>
      </div>
    </div>
  );
};
