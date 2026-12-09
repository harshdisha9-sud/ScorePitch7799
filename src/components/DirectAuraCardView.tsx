import React, { useState } from 'react';
import { PlayerProfile } from '../types/cricket';
import { buildAuraCardShareUrl } from '../utils/auraCardLink';
import { calcEconomy, calcStrikeRate, formatOvers } from '../utils/scoringEngine';
import { ShareAuraModal } from './ShareAuraModal';

interface DirectAuraCardViewProps {
  cardId: string;
  player: PlayerProfile | null;
  rank: number;
  totalPlayers: number;
  isDark: boolean;
  isStandaloneGuest: boolean;
  onToggleTheme?: () => void;
  onViewAllCards: () => void;
  onGoHome: () => void;
  onSaveToSquad?: (player: PlayerProfile) => void;
  isAlreadyInSquad?: boolean;
}

export const DirectAuraCardView: React.FC<DirectAuraCardViewProps> = ({
  cardId,
  player,
  rank,
  totalPlayers,
  isDark,
  isStandaloneGuest,
  onToggleTheme,
  onViewAllCards,
  onGoHome,
  onSaveToSquad,
  isAlreadyInSquad = true,
}) => {
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyDirectLink = async () => {
    if (!player) return;
    const shareUrl = buildAuraCardShareUrl(player, rank, totalPlayers);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      setCopiedLink(false);
    }
  };

  const cardBody = !player ? (
    <section className="max-w-xl mx-auto bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[12px] p-6 sm:p-8 flex flex-col gap-4 text-center items-center">
      <div className="w-12 h-12 rounded-[8px] bg-light-surface-container dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary flex items-center justify-center">
        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
          badge
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-headline text-[22px] leading-[28px] font-bold text-light-on-surface dark:text-dark-on-surface">
          Aura Card Not Found
        </h1>
        <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
          No saved player matched card ID <span className="font-mono text-[13px]">{cardId}</span> on this device. Ask the player to share their card using the Share Card button to include their full stats link.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={onViewAllCards}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[13px] font-semibold whitespace-nowrap cursor-pointer"
        >
          <span>View All Aura Cards</span>
        </button>
        <button
          type="button"
          onClick={onGoHome}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold whitespace-nowrap cursor-pointer"
        >
          <span>Open Crease Hub</span>
        </button>
      </div>
    </section>
  ) : (
    <section className="max-w-2xl mx-auto flex flex-col gap-5">
      {/* Navigation row */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onViewAllCards}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary font-label text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
            arrow_back
          </span>
          <span>{isStandaloneGuest ? 'Explore Crease' : 'All Aura Cards'}</span>
        </button>

        <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Direct Aura Card
        </span>
      </div>

      {/* Main Spotlight Aura Card */}
      <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[12px] p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0 flex flex-col gap-1">
            <p className="font-label text-[13px] font-semibold text-light-secondary dark:text-dark-secondary">
              {rank === 1 && totalPlayers > 1
                ? `Rank #1 Top Aura Leader · ${player.auraTier} · ${player.role}`
                : `Rank #${rank} · ${player.auraTier} · ${player.role}`}
            </p>
            <h1 className="font-headline text-[30px] sm:text-[34px] leading-[36px] sm:leading-[40px] font-bold text-light-on-surface dark:text-dark-on-surface">
              {player.name}
            </h1>
            <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              “{player.auraTitle}” · {player.teamTag}
            </p>
          </div>

          <div className="px-4 py-3 rounded-[8px] bg-light-surface-container dark:bg-dark-surface-container-high sm:text-right shrink-0">
            <span className="block font-label text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              TOTAL AURA XP
            </span>
            <span className="block font-mono text-[32px] leading-[36px] font-bold tabular-nums text-light-primary dark:text-dark-primary mt-0.5">
              {player.auraPoints}
            </span>
          </div>
        </div>

        {/* Career Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded-[8px] p-4 flex flex-col gap-1">
            <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Batting Career
            </span>
            <p className="font-mono text-[26px] leading-[32px] font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {player.runs} runs
            </p>
            <p className="font-mono text-[13px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              SR {calcStrikeRate(player.runs, player.ballsFaced)} · HS {player.highScore} · {player.fours}×4 · {player.sixes}×6
            </p>
          </div>

          <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded-[8px] p-4 flex flex-col gap-1">
            <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Bowling Career
            </span>
            <p className="font-mono text-[26px] leading-[32px] font-bold tabular-nums text-light-secondary dark:text-dark-secondary">
              {player.wickets} wkts
            </p>
            <p className="font-mono text-[13px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {formatOvers(player.ballsBowled)} ov · Econ {calcEconomy(player.runsConceded, player.ballsBowled)} · {player.runsConceded} runs
            </p>
          </div>
        </div>

        {/* Meta strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant text-[13px]">
          <span className="font-body text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Matches Played:{' '}
            <strong className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {player.matches}
            </strong>{' '}
            · Balls Faced:{' '}
            <strong className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {player.ballsFaced}
            </strong>
          </span>
          <span className="font-label text-[12px] font-semibold text-light-secondary dark:text-dark-secondary">
            Scored live on Crease
          </span>
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="min-h-[44px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-95 font-label text-[14px] font-semibold whitespace-nowrap transition-opacity cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              share
            </span>
            <span>Share Aura Card</span>
          </button>

          <button
            type="button"
            onClick={handleCopyDirectLink}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              {copiedLink ? 'check' : 'link'}
            </span>
            <span>{copiedLink ? 'Card Link Copied' : 'Copy Card Link'}</span>
          </button>

          {!isAlreadyInSquad && onSaveToSquad && (
            <button
              type="button"
              onClick={() => onSaveToSquad(player)}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant text-light-secondary dark:text-dark-secondary hover:border-light-secondary dark:hover:border-dark-secondary font-label text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                person_add
              </span>
              <span>Save to Squad</span>
            </button>
          )}
        </div>
      </article>

      {/* Promotional Challenge CTA for incoming visitors */}
      <div className="bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-headline text-[17px] font-bold text-light-on-surface dark:text-dark-on-surface">
            Think you can beat {player.auraPoints} Aura XP?
          </h2>
          <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Score your next gully, turf, or club cricket match live on Crease and build your own Aura Card.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoHome}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[6px] bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-label text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            sports_cricket
          </span>
          <span>{isStandaloneGuest ? 'Start Scoring on Crease' : 'Go to Match Hub'}</span>
        </button>
      </div>

      {showShareModal && (
        <ShareAuraModal
          player={player}
          rank={rank}
          totalPlayers={totalPlayers}
          defaultDarkTheme={isDark}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </section>
  );

  if (!isStandaloneGuest) {
    return cardBody;
  }

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col">
      <header className="sticky top-0 z-30 h-[56px] bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                sports_cricket
              </span>
            </div>
            <span className="font-headline text-[18px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
              Crease
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {isDark ? 'light_mode' : 'dark_mode'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onGoHome}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[13px] font-semibold whitespace-nowrap cursor-pointer"
            >
              <span>Open Crease</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {cardBody}
      </main>
    </div>
  );
};
