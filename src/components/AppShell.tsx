import React from 'react';
import { AppTab, MatchState, UserSession } from '../types/cricket';

interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  session: UserSession;
  onSignOut: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  activeMatch: MatchState | null;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: string }[] = [
  { id: 'home', label: 'Hub', icon: 'home' },
  { id: 'live', label: 'Live Match', icon: 'scoreboard' },
  { id: 'aura', label: 'Aura Cards', icon: 'workspace_premium' },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  session,
  onSignOut,
  isDark,
  onToggleTheme,
  activeMatch,
  children,
}) => {
  const hasLiveInnings = Boolean(activeMatch && activeMatch.status !== 'completed');

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col">
      {/* Top Bar: Clean 3-zone header on desktop, compact 52px bar on mobile */}
      <header className="sticky top-0 z-30 h-[56px] bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-[6px]"
          >
            <div className="w-8 h-8 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                sports_cricket
              </span>
            </div>
            <span className="font-headline text-[18px] leading-[24px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
              Crease
            </span>
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const isActive =
                activeTab === item.id || (activeTab === 'setup' && item.id === 'live');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-1.5 text-[14px] font-label font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {item.label}
                    {item.id === 'live' && hasLiveInnings && (
                      <span className="text-[11px] font-mono font-semibold text-light-secondary dark:text-dark-secondary">
                        · {activeMatch!.innings[activeMatch!.currentInningsIndex]?.runs}/
                        {activeMatch!.innings[activeMatch!.currentInningsIndex]?.wickets}
                      </span>
                    )}
                  </span>
                  {isActive && (
                    <span className="absolute left-0 right-0 -bottom-[15px] h-[2px] bg-light-primary dark:bg-dark-primary" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action + Theme / Account */}
          <div className="flex items-center gap-2 shrink-0">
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

            <button
              type="button"
              onClick={() => onSelectTab('setup')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:opacity-90 font-label text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                add
              </span>
              <span>New Match</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${session.displayName} — Sign out`}
              aria-label="Sign out"
              className="inline-flex items-center gap-1.5 px-2.5 h-10 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary font-label text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                logout
              </span>
              <span className="hidden lg:inline max-w-[100px] truncate">{session.displayName}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-3 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            activeTab === item.id || (activeTab === 'setup' && item.id === 'live');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                isActive
                  ? 'text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[21px] ${
                  isActive ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="font-label text-[11px] leading-[14px] font-semibold tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
