import React, { useState } from 'react';
import { MATCH_PRESETS, MatchPreset } from '../data/defaults';
import { AppTab, MatchState, PlayerProfile, UserSession } from '../types/cricket';
import { calcEconomy, calcRunRate, calcStrikeRate, formatOvers } from '../utils/scoringEngine';

interface HomeHubViewProps {
  session: UserSession;
  activeMatch: MatchState | null;
  matchHistory: MatchState[];
  players: PlayerProfile[];
  onNavigate: (tab: AppTab) => void;
  onStartPreset: (preset: MatchPreset) => void;
}

export const HomeHubView: React.FC<HomeHubViewProps> = ({
  session,
  activeMatch,
  matchHistory,
  players,
  onNavigate,
  onStartPreset,
}) => {
  const [selectedHistoryMatch, setSelectedHistoryMatch] = useState<MatchState | null>(null);

  const activeInnings =
    activeMatch && activeMatch.status !== 'completed'
      ? activeMatch.innings[activeMatch.currentInningsIndex]
      : null;

  const topPlayers = players.slice(0, 3);

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      {/* Header Greeting & Primary Action */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-5">
        <div className="flex flex-col gap-1">
          <p className="font-label text-[12px] leading-[16px] font-semibold text-light-secondary dark:text-dark-secondary">
            {session.mode === 'guest' ? 'Local Guest Session' : `Signed in · ${session.email || session.displayName}`}
          </p>
          <h1 className="font-headline text-[28px] leading-[34px] lg:text-[34px] lg:leading-[40px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
            Matchday Hub
          </h1>
          <p className="font-body text-[14px] leading-[20px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Launch a match in seconds, run the toss, and inspect your squad scorecards.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('setup')}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:opacity-90 font-label text-[14px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              play_arrow
            </span>
            <span>New Match</span>
          </button>
        </div>
      </section>

      {/* Active Match Banner (if live) */}
      {activeMatch && activeInnings && (
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-5 lg:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2 text-[12px] font-label font-semibold text-light-primary dark:text-dark-primary">
              <span>
                {activeMatch.status === 'innings_break' ? 'Innings Break' : 'Live Innings'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {activeMatch.config.playersPerSide}v{activeMatch.config.playersPerSide} ·{' '}
                {activeMatch.config.oversPerInnings} Overs
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h2 className="font-headline text-[22px] leading-[28px] font-bold text-light-on-surface dark:text-dark-on-surface">
                {activeInnings.battingTeam} vs {activeInnings.bowlingTeam}
              </h2>
              <span className="font-mono text-[22px] font-bold tabular-nums text-light-primary dark:text-dark-primary">
                {activeInnings.runs}/{activeInnings.wickets}{' '}
                <span className="text-[14px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  ({formatOvers(activeInnings.legalBalls)} ov · CRR{' '}
                  {calcRunRate(activeInnings.runs, activeInnings.legalBalls)})
                </span>
              </span>
            </div>

            <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {activeMatch.status === 'innings_break'
                ? `${activeInnings.bowlingTeam} need ${activeMatch.targetScore} runs to win.`
                : `Striker: ${activeInnings.striker} · Bowler: ${activeInnings.currentBowler}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('live')}
            className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[6px] bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:opacity-95 font-label text-[14px] font-semibold whitespace-nowrap shrink-0 transition-opacity cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              scoreboard
            </span>
            <span>{activeMatch.status === 'innings_break' ? 'Start 2nd Innings' : 'Resume Scoring'}</span>
          </button>
        </article>
      )}

      {/* Main 2-column layout: Quick Presets + History on Left, Aura Leaders on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 columns: Quick Format Presets + Match History */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Quick Start Presets */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-[18px] leading-[24px] font-bold text-light-on-surface dark:text-dark-on-surface">
                Quick Start Formats
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('setup')}
                className="font-label text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
              >
                Customize Rules →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MATCH_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onStartPreset(preset)}
                  className="text-left bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary rounded-[8px] p-4 flex flex-col gap-1.5 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors">
                      {preset.title}
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </div>
                  <span className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {preset.subtitle}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Recent Scorecards */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-[18px] leading-[24px] font-bold text-light-on-surface dark:text-dark-on-surface">
                Recent Scorecards
              </h2>
              <span className="font-mono text-[12px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {matchHistory.length} saved
              </span>
            </div>

            {matchHistory.length === 0 ? (
              <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-6 text-center">
                <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No completed matches yet. Start a match to record your first scorecard.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {matchHistory.map((m) => {
                  const inn1 = m.innings[0];
                  const inn2 = m.innings[1];
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedHistoryMatch(m)}
                      className="w-full text-left bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-secondary dark:hover:border-dark-secondary rounded-[8px] p-4 flex flex-col gap-3 transition-colors cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <span className="font-label font-semibold text-light-secondary dark:text-dark-secondary">
                          {m.resultSummary || 'Completed'}
                        </span>
                        <span className="font-mono tabular-nums">
                          {m.config.playersPerSide}v{m.config.playersPerSide} ·{' '}
                          {m.config.oversPerInnings} ov
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="flex items-center justify-between bg-light-surface-container-low dark:bg-dark-surface-container rounded-[6px] px-3 py-2">
                          <span className="font-body text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                            {inn1.battingTeam}
                          </span>
                          <span className="font-mono text-[14px] font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface shrink-0 ml-2">
                            {inn1.runs}/{inn1.wickets}{' '}
                            <span className="text-[12px] font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              ({formatOvers(inn1.legalBalls)})
                            </span>
                          </span>
                        </div>

                        {inn2 && (
                          <div className="flex items-center justify-between bg-light-surface-container-low dark:bg-dark-surface-container rounded-[6px] px-3 py-2">
                            <span className="font-body text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                              {inn2.battingTeam}
                            </span>
                            <span className="font-mono text-[14px] font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface shrink-0 ml-2">
                              {inn2.runs}/{inn2.wickets}{' '}
                              <span className="text-[12px] font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                ({formatOvers(inn2.legalBalls)})
                              </span>
                            </span>
                          </div>
                        )}
                      </div>

                      {m.manOfTheMatch && (
                        <div className="flex items-center justify-between text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <span>
                            Star: <strong className="text-light-on-surface dark:text-dark-on-surface">{m.manOfTheMatch.name}</strong> ({m.manOfTheMatch.summary})
                          </span>
                          <span className="font-label font-semibold text-light-primary dark:text-dark-primary">
                            View Scorecard →
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right 4 columns: Player Aura Leaders */}
        <aside className="lg:col-span-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-[18px] leading-[24px] font-bold text-light-on-surface dark:text-dark-on-surface">
              Aura Leaders
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('aura')}
              className="font-label text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              All Cards →
            </button>
          </div>

          {topPlayers.length === 0 ? (
            <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant py-3">
              Your players will appear here once you add them in Aura Cards or assign lineups in a new match.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
              {topPlayers.map((player, index) => (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => onNavigate('aura')}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left hover:opacity-85 transition-opacity cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-[6px] bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center font-mono text-[13px] font-bold text-light-primary dark:text-dark-primary shrink-0">
                      0{index + 1}
                    </div>
                    <div className="min-w-0">
                      <p className="font-body text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {player.name}
                      </p>
                      <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {player.auraTitle} · {player.role}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-mono text-[14px] font-bold tabular-nums text-light-secondary dark:text-dark-secondary">
                      {player.auraPoints}
                    </p>
                    <p className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Aura XP
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigate('aura')}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high font-label text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary" aria-hidden="true">
              workspace_premium
            </span>
            <span>Inspect Player Aura Cards</span>
          </button>
        </aside>
      </div>

      {/* Full Scorecard Modal for History Inspection */}
      {selectedHistoryMatch && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Match Scorecard"
        >
          <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[12px] p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
              <div>
                <p className="font-label text-[12px] font-semibold text-light-secondary dark:text-dark-secondary">
                  {selectedHistoryMatch.resultSummary}
                </p>
                <h3 className="font-headline text-[20px] font-bold text-light-on-surface dark:text-dark-on-surface">
                  {selectedHistoryMatch.config.teamAName} vs {selectedHistoryMatch.config.teamBName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHistoryMatch(null)}
                aria-label="Close scorecard"
                className="w-10 h-10 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {selectedHistoryMatch.innings.map((inn) => (
              <div key={inn.inningsNumber} className="flex flex-col gap-3">
                <div className="flex items-center justify-between bg-light-surface-container-low dark:bg-dark-surface-container rounded-[6px] px-3.5 py-2.5">
                  <span className="font-headline text-[15px] font-bold text-light-on-surface dark:text-dark-on-surface">
                    {inn.battingTeam} ({inn.inningsNumber === 1 ? '1st' : '2nd'} Inn)
                  </span>
                  <span className="font-mono text-[15px] font-bold tabular-nums text-light-primary dark:text-dark-primary">
                    {inn.runs}/{inn.wickets} ({formatOvers(inn.legalBalls)} ov)
                  </span>
                </div>

                {/* Batting Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-label text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <th className="py-1.5 pr-3">Batter</th>
                        <th className="py-1.5 px-2 text-right">R</th>
                        <th className="py-1.5 px-2 text-right">B</th>
                        <th className="py-1.5 px-2 text-right">4s</th>
                        <th className="py-1.5 px-2 text-right">6s</th>
                        <th className="py-1.5 pl-2 text-right">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40 text-[13px]">
                      {Object.values(inn.batters).map((b) => (
                        <tr key={b.playerName}>
                          <td className="py-2 pr-3">
                            <p className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                              {b.playerName}
                              {!b.isOut ? '*' : ''}
                            </p>
                            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {b.isOut ? b.dismissalText || 'out' : 'not out'}
                            </p>
                          </td>
                          <td className="py-2 px-2 text-right font-mono font-bold tabular-nums">
                            {b.runs}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {b.balls}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {b.fours}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {b.sixes}
                          </td>
                          <td className="py-2 pl-2 text-right font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {calcStrikeRate(b.runs, b.balls)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Bowling Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-label text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <th className="py-1.5 pr-3">Bowler</th>
                        <th className="py-1.5 px-2 text-right">O</th>
                        <th className="py-1.5 px-2 text-right">R</th>
                        <th className="py-1.5 px-2 text-right">W</th>
                        <th className="py-1.5 pl-2 text-right">ECON</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40 text-[13px]">
                      {Object.values(inn.bowlers).map((bw) => (
                        <tr key={bw.playerName}>
                          <td className="py-2 pr-3 font-semibold text-light-on-surface dark:text-dark-on-surface">
                            {bw.playerName}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">
                            {formatOvers(bw.balls)}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">
                            {bw.runsConceded}
                          </td>
                          <td className="py-2 px-2 text-right font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary">
                            {bw.wickets}
                          </td>
                          <td className="py-2 pl-2 text-right font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {calcEconomy(bw.runsConceded, bw.balls)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
