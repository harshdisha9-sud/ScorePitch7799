import React, { useState } from 'react';
import {
  AppTab,
  DismissalKind,
  MatchState,
} from '../types/cricket';
import {
  calcEconomy,
  calcRunRate,
  calcStrikeRate,
  DeliveryInput,
  formatOvers,
} from '../utils/scoringEngine';

interface LiveScorerViewProps {
  match: MatchState | null;
  canUndo: boolean;
  onRecordDelivery: (input: DeliveryInput) => void;
  onUndo: () => void;
  onSwapStrike: () => void;
  onChangeBowler: (bowlerName: string) => void;
  onChangeStriker: (batterName: string) => void;
  onEndInningsEarly: () => void;
  onStartSecondInnings: () => void;
  onSaveAndExit: () => void;
  onRematch: () => void;
  onNavigate: (tab: AppTab) => void;
}

export const LiveScorerView: React.FC<LiveScorerViewProps> = ({
  match,
  canUndo,
  onRecordDelivery,
  onUndo,
  onSwapStrike,
  onChangeBowler,
  onChangeStriker,
  onEndInningsEarly,
  onStartSecondInnings,
  onSaveAndExit,
  onRematch,
  onNavigate,
}) => {
  const [showWicketSheet, setShowWicketSheet] = useState(false);
  const [dismissalEnd, setDismissalEnd] = useState<'striker' | 'non_striker'>('striker');
  const [showBowlerModal, setShowBowlerModal] = useState(false);
  const [showBatterModal, setShowBatterModal] = useState(false);
  const [showExtraRunsPrompt, setShowExtraRunsPrompt] = useState<'wide' | 'no_ball' | 'bye' | null>(null);
  const [sideTab, setSideTab] = useState<'scoreboard' | 'feed'>('scoreboard');

  const inn = match?.innings[match.currentInningsIndex];

  if (!match || !inn) {
    return (
      <div className="max-w-xl mx-auto my-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-8 text-center flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-[8px] bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center text-light-primary dark:text-dark-primary">
          <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
            scoreboard
          </span>
        </div>
        <h1 className="font-headline text-[22px] font-bold text-light-on-surface dark:text-dark-on-surface">
          No Active Match at the Crease
        </h1>
        <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Set up teams, squad size, and gully rules to start live ball-by-ball scoring.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('setup')}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[14px] font-semibold cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>Set Up Match</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="min-h-[44px] px-4 py-2.5 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant font-label text-[14px] font-semibold cursor-pointer"
          >
            Back to Hub
          </button>
        </div>
      </div>
    );
  }

  const strikerStats = inn.batters[inn.striker];
  const nonStrikerStats = inn.nonStriker ? inn.batters[inn.nonStriker] : null;
  const bowlerStats = inn.bowlers[inn.currentBowler];

  const totalBallsInInnings = match.config.oversPerInnings * 6;
  const ballsRemaining = Math.max(0, totalBallsInInnings - inn.legalBalls);
  const runsNeeded =
    match.currentInningsIndex === 1 && match.targetScore !== undefined
      ? Math.max(0, match.targetScore - inn.runs)
      : null;
  const requiredRate =
    runsNeeded !== null && ballsRemaining > 0
      ? ((runsNeeded / ballsRemaining) * 6).toFixed(2)
      : null;

  const availableDismissals: DismissalKind[] = [
    'Bowled',
    'Caught',
    'Run Out',
    'Stumped',
    'LBW',
    'Hit Wicket',
    ...(match.config.rules.oneTipOneHand ? (['One-Tip One-Hand'] as DismissalKind[]) : []),
    ...(match.config.rules.directRoofOut ? (['Direct Wall Out'] as DismissalKind[]) : []),
  ];

  // Match Completed Screen
  if (match.status === 'completed') {
    const inn1 = match.innings[0];
    const inn2 = match.innings[1];
    return (
      <div className="flex flex-col gap-6">
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-label text-[12px] font-semibold text-light-secondary dark:text-dark-secondary">
                Match Complete
              </p>
              <h1 className="font-headline text-[26px] leading-[32px] font-bold text-light-on-surface dark:text-dark-on-surface">
                {match.resultSummary}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onRematch}
                className="min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant font-label text-[14px] font-semibold cursor-pointer"
              >
                Rematch
              </button>
              <button
                type="button"
                onClick={onSaveAndExit}
                className="min-h-[44px] px-5 py-2 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[14px] font-semibold cursor-pointer"
              >
                Done &amp; Save
              </button>
            </div>
          </div>

          {match.manOfTheMatch && (
            <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded-[6px] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                  workspace_premium
                </span>
                <span className="font-body text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Player of the Match: {match.manOfTheMatch.name}
                </span>
              </div>
              <span className="font-mono text-[13px] font-semibold tabular-nums text-light-secondary dark:text-dark-secondary">
                {match.manOfTheMatch.summary}
              </span>
            </div>
          )}
        </article>

        {/* Both Innings Summaries */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[inn1, inn2].filter(Boolean).map((inning) => {
            if (!inning) return null;
            return (
              <section
                key={inning.inningsNumber}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-5 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
                  <h2 className="font-headline text-[17px] font-bold text-light-on-surface dark:text-dark-on-surface">
                    {inning.battingTeam} ({inning.inningsNumber === 1 ? '1st' : '2nd'})
                  </h2>
                  <span className="font-mono text-[18px] font-bold tabular-nums text-light-primary dark:text-dark-primary">
                    {inning.runs}/{inning.wickets}{' '}
                    <span className="text-[13px] font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      ({formatOvers(inning.legalBalls)} ov)
                    </span>
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-label text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <th className="py-1.5 pr-2">Batter</th>
                        <th className="py-1.5 px-2 text-right">R</th>
                        <th className="py-1.5 px-2 text-right">B</th>
                        <th className="py-1.5 px-2 text-right">4s</th>
                        <th className="py-1.5 px-2 text-right">6s</th>
                        <th className="py-1.5 pl-2 text-right">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
                      {Object.values(inning.batters).map((b) => (
                        <tr key={b.playerName}>
                          <td className="py-2 pr-2">
                            <span className="font-semibold">
                              {b.playerName}
                              {(b.playerName === match.config.teamACaptain ||
                                b.playerName === match.config.teamBCaptain) && (
                                <span className="ml-1 text-[11px] font-label font-semibold text-light-secondary dark:text-dark-secondary">
                                  (c)
                                </span>
                              )}
                              {!b.isOut ? '*' : ''}
                            </span>
                            <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {b.isOut ? b.dismissalText : 'not out'}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right font-mono font-bold tabular-nums">
                            {b.runs}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">{b.balls}</td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">{b.fours}</td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">{b.sixes}</td>
                          <td className="py-2 pl-2 text-right font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {calcStrikeRate(b.runs, b.balls)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="overflow-x-auto pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-label text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <th className="py-1.5 pr-2">Bowler</th>
                        <th className="py-1.5 px-2 text-right">O</th>
                        <th className="py-1.5 px-2 text-right">R</th>
                        <th className="py-1.5 px-2 text-right">W</th>
                        <th className="py-1.5 pl-2 text-right">ECON</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
                      {Object.values(inning.bowlers).map((bw) => (
                        <tr key={bw.playerName}>
                          <td className="py-2 pr-2 font-semibold">{bw.playerName}</td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">
                            {formatOvers(bw.balls)}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">
                            {bw.runsConceded}
                          </td>
                          <td className="py-2 px-2 text-right font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary">
                            {bw.wickets}
                          </td>
                          <td className="py-2 pl-2 text-right font-mono tabular-nums">
                            {calcEconomy(bw.runsConceded, bw.balls)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  // Innings Break Screen
  if (match.status === 'innings_break') {
    const first = match.innings[0];
    return (
      <div className="max-w-xl mx-auto my-6 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-6 flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <span className="font-label text-[12px] font-semibold text-light-secondary dark:text-dark-secondary">
            Innings Break · {first.completionReason}
          </span>
          <h1 className="font-headline text-[24px] font-bold text-light-on-surface dark:text-dark-on-surface">
            {first.battingTeam}: {first.runs}/{first.wickets} ({formatOvers(first.legalBalls)} ov)
          </h1>
          <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <strong className="text-light-primary dark:text-dark-primary">{first.bowlingTeam}</strong>{' '}
            need <strong className="font-mono tabular-nums">{match.targetScore}</strong> runs in{' '}
            {match.config.oversPerInnings} overs to win.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStartSecondInnings}
            className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[14px] font-semibold cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              play_arrow
            </span>
            <span>Start 2nd Innings Chase</span>
          </button>

          {canUndo && (
            <button
              type="button"
              onClick={onUndo}
              className="min-h-[46px] inline-flex items-center gap-1.5 px-4 py-3 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant font-label text-[14px] font-semibold cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                undo
              </span>
              <span>Undo Last Ball</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left 7 columns: Scoreboard, Batters/Bowler, This Over & Keypad */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        {/* Top Scoreboard Card */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 text-[12px] font-label font-semibold">
            <span className="text-light-primary dark:text-dark-primary">
              {inn.inningsNumber === 1 ? '1st Innings' : '2nd Innings Chase'} · {inn.battingTeam} vs{' '}
              {inn.bowlingTeam}
            </span>
            <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              CRR {calcRunRate(inn.runs, inn.legalBalls)}
            </span>
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-[38px] leading-[42px] sm:text-[44px] sm:leading-[48px] font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {inn.runs}/{inn.wickets}
              </span>
              <span className="font-mono text-[16px] font-semibold tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                ({formatOvers(inn.legalBalls)} / {match.config.oversPerInnings}.0 ov)
              </span>
            </div>

            {runsNeeded !== null && (
              <div className="bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container px-3 py-1.5 rounded-[6px] font-mono text-[12px] font-semibold tabular-nums">
                Need {runsNeeded} off {ballsRemaining}b {requiredRate ? `· RRR ${requiredRate}` : ''}
              </div>
            )}
          </div>

          {/* Free Hit Strip */}
          {inn.isFreeHitNext && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[12px] font-semibold">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  bolt
                </span>
                <span>FREE HIT ACTIVE</span>
              </div>
            </div>
          )}

          {/* Batters & Bowler Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            {/* Batters */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-label text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  At the Crease
                </span>
                <div className="flex items-center gap-2">
                  {inn.nonStriker && (
                    <button
                      type="button"
                      onClick={onSwapStrike}
                      className="font-label text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                    >
                      Swap Strike
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowBatterModal(true)}
                    className="font-label text-[11px] font-semibold text-light-secondary dark:text-dark-secondary hover:underline cursor-pointer"
                  >
                    Change
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between bg-light-surface-container-low dark:bg-dark-surface-container rounded-[6px] px-3 py-2">
                <span className="font-body text-[13px] font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                  {inn.striker}
                  {(inn.striker === match.config.teamACaptain ||
                    inn.striker === match.config.teamBCaptain) && (
                    <span className="ml-1 text-[11px] font-label font-semibold text-light-secondary dark:text-dark-secondary">
                      (c)
                    </span>
                  )}{' '}
                  <span className="text-light-primary dark:text-dark-primary">*</span>
                </span>
                <span className="font-mono text-[13px] font-bold tabular-nums shrink-0 ml-2">
                  {strikerStats?.runs ?? 0}{' '}
                  <span className="text-[11px] font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    ({strikerStats?.balls ?? 0}) · SR{' '}
                    {calcStrikeRate(strikerStats?.runs ?? 0, strikerStats?.balls ?? 0)}
                  </span>
                </span>
              </div>

              {inn.nonStriker && nonStrikerStats ? (
                <div className="flex items-center justify-between bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant/60 rounded-[6px] px-3 py-1.5">
                  <span className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {inn.nonStriker}
                    {(inn.nonStriker === match.config.teamACaptain ||
                      inn.nonStriker === match.config.teamBCaptain) && (
                      <span className="ml-1 text-[11px] font-label font-semibold text-light-secondary dark:text-dark-secondary">
                        (c)
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[12px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 ml-2">
                    {nonStrikerStats.runs} ({nonStrikerStats.balls}) · SR{' '}
                    {calcStrikeRate(nonStrikerStats.runs, nonStrikerStats.balls)}
                  </span>
                </div>
              ) : (
                <div className="px-3 py-1.5 rounded-[6px] bg-light-surface-container dark:bg-dark-surface-container text-[12px] font-label font-semibold text-light-primary dark:text-dark-primary">
                  Last Man Standing (Solo)
                </div>
              )}
            </div>

            {/* Bowler */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-label text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Bowling
                </span>
                <button
                  type="button"
                  onClick={() => setShowBowlerModal(true)}
                  className="font-label text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                >
                  Change Bowler
                </button>
              </div>

              <div className="flex-1 flex flex-col justify-between bg-light-surface-container-low dark:bg-dark-surface-container rounded-[6px] px-3 py-2.5 gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-body text-[14px] font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {inn.currentBowler}
                    {(inn.currentBowler === match.config.teamACaptain ||
                      inn.currentBowler === match.config.teamBCaptain) && (
                      <span className="ml-1 text-[11px] font-label font-semibold text-light-secondary dark:text-dark-secondary">
                        (c)
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[13px] font-bold tabular-nums text-light-secondary dark:text-dark-secondary">
                    {bowlerStats?.wickets ?? 0}-{bowlerStats?.runsConceded ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[12px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>Ov: {formatOvers(bowlerStats?.balls ?? 0)}</span>
                  <span>
                    Econ: {calcEconomy(bowlerStats?.runsConceded ?? 0, bowlerStats?.balls ?? 0)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* This Over Strip */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
              This Over
            </span>
            <div className="flex-1 flex items-center gap-1.5 overflow-x-auto py-0.5">
              {inn.currentOverEvents.length === 0 ? (
                <span className="font-body text-[12px] text-light-outline dark:text-dark-outline">
                  Ready for ball 1
                </span>
              ) : (
                inn.currentOverEvents.map((ev) => {
                  const isBoundary = ev.displayCode === '4' || ev.displayCode === '6' || ev.displayCode === '8' || ev.displayCode === '12';
                  const isWicket = ev.isWicket;
                  const isExtra = Boolean(ev.extraType);
                  return (
                    <span
                      key={ev.id}
                      className={`min-w-[32px] h-8 px-1.5 rounded-[6px] font-mono text-[12px] font-bold tabular-nums inline-flex items-center justify-center shrink-0 ${
                        isWicket
                          ? 'bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error'
                          : isBoundary
                            ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                            : isExtra
                              ? 'bg-light-surface-container-high dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant'
                              : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant/70 dark:border-dark-outline-variant/70'
                      }`}
                    >
                      {ev.displayCode}
                    </span>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* Bowler Prompt after Over End */}
        {inn.needsNewBowler && (
          <div className="bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container rounded-[8px] px-4 py-3 flex items-center justify-between gap-3">
            <span className="font-label text-[13px] font-semibold">
              Over complete! Select the bowler for the next over.
            </span>
            <button
              type="button"
              onClick={() => setShowBowlerModal(true)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-[6px] bg-light-secondary dark:bg-dark-on-secondary-container text-light-on-secondary dark:text-white font-label text-[12px] font-semibold whitespace-nowrap cursor-pointer"
            >
              Pick Bowler
            </button>
          </div>
        )}

        {/* Ergonomic Scoring Keypad */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-4 flex flex-col gap-3">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {[
              { label: '0', sub: 'Dot', runs: 0, highlight: false },
              { label: '1', sub: 'Single', runs: 1, highlight: false },
              { label: '2', sub: 'Two', runs: 2, highlight: false },
              { label: '3', sub: 'Three', runs: 3, highlight: false },
              { label: '4', sub: 'Four', runs: 4, highlight: true },
              { label: '6', sub: 'Six', runs: 6, highlight: true },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => onRecordDelivery({ type: 'runs', runs: btn.runs })}
                className={`min-h-[58px] rounded-[8px] flex flex-col items-center justify-center border transition-transform active:scale-[0.97] cursor-pointer ${
                  btn.highlight
                    ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary border-transparent'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                }`}
              >
                <span className="font-mono text-[20px] leading-[22px] font-bold tabular-nums">
                  {btn.label}
                </span>
                <span className="font-label text-[11px] opacity-85">{btn.sub}</span>
              </button>
            ))}
          </div>

          {/* Extras & Wicket Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => setShowExtraRunsPrompt('wide')}
              className="min-h-[48px] rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high font-label text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              Wide
            </button>
            <button
              type="button"
              onClick={() => setShowExtraRunsPrompt('no_ball')}
              className="min-h-[48px] rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high font-label text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              No Ball
            </button>
            <button
              type="button"
              onClick={() => setShowExtraRunsPrompt('bye')}
              className="min-h-[48px] rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high font-label text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              Bye
            </button>
            <button
              type="button"
              onClick={() => setShowWicketSheet(true)}
              className="min-h-[48px] rounded-[6px] bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error hover:opacity-95 font-label text-[14px] font-bold cursor-pointer"
            >
              Wicket
            </button>
          </div>

          {/* Utility Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant font-label text-[12px] font-semibold disabled:opacity-40 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  undo
                </span>
                <span>Undo</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onEndInningsEarly}
              className="min-h-[40px] px-3 py-1.5 rounded-[6px] text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-label text-[12px] font-semibold cursor-pointer"
            >
              End Innings
            </button>
          </div>
        </section>
      </div>

      {/* Right 5 columns: Ball-by-Ball Commentary Feed & Live Rules */}
      <aside className="lg:col-span-5 flex flex-col gap-4">
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-light-surface-container-low dark:bg-dark-surface-container rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={() => setSideTab('scoreboard')}
                className={`px-3 py-1.5 rounded-[4px] font-label text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  sideTab === 'scoreboard'
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-xs'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                Scoreboard
              </button>
              <button
                type="button"
                onClick={() => setSideTab('feed')}
                className={`px-3 py-1.5 rounded-[4px] font-label text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  sideTab === 'feed'
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-xs'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                Ball-by-Ball ({inn.ballLog.length})
              </button>
            </div>
            <span className="font-mono text-[12px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
              Extras: {inn.extras.wides + inn.extras.noBalls + inn.extras.byes}
            </span>
          </div>

          {sideTab === 'scoreboard' ? (
            <div className="flex flex-col gap-4">
              {/* Live Batting Table with Strike Rate */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-label text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <th className="py-1.5 pr-2">Batter</th>
                      <th className="py-1.5 px-1.5 text-right">R</th>
                      <th className="py-1.5 px-1.5 text-right">B</th>
                      <th className="py-1.5 px-1.5 text-right">4s</th>
                      <th className="py-1.5 px-1.5 text-right">6s</th>
                      <th className="py-1.5 pl-1.5 text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
                    {Object.values(inn.batters).map((b) => {
                      const isStriker = b.playerName === inn.striker && !b.isOut;
                      return (
                        <tr key={b.playerName}>
                          <td className="py-2 pr-2">
                            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                              {b.playerName}
                              {(b.playerName === match.config.teamACaptain ||
                                b.playerName === match.config.teamBCaptain) && (
                                <span className="ml-1 text-[11px] font-label font-semibold text-light-secondary dark:text-dark-secondary">
                                  (c)
                                </span>
                              )}
                              {isStriker && (
                                <span className="ml-0.5 text-light-primary dark:text-dark-primary">*</span>
                              )}
                            </span>
                            <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {b.isOut ? b.dismissalText : 'not out'}
                            </span>
                          </td>
                          <td className="py-2 px-1.5 text-right font-mono font-bold tabular-nums">
                            {b.runs}
                          </td>
                          <td className="py-2 px-1.5 text-right font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {b.balls}
                          </td>
                          <td className="py-2 px-1.5 text-right font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {b.fours}
                          </td>
                          <td className="py-2 px-1.5 text-right font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {b.sixes}
                          </td>
                          <td className="py-2 pl-1.5 text-right font-mono font-semibold tabular-nums text-light-secondary dark:text-dark-secondary">
                            {calcStrikeRate(b.runs, b.balls)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Live Bowling Table */}
              <div className="overflow-x-auto pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-label text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <th className="py-1.5 pr-2">Bowler</th>
                      <th className="py-1.5 px-1.5 text-right">O</th>
                      <th className="py-1.5 px-1.5 text-right">R</th>
                      <th className="py-1.5 px-1.5 text-right">W</th>
                      <th className="py-1.5 pl-1.5 text-right">ECON</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
                    {Object.values(inn.bowlers).map((bw) => (
                      <tr key={bw.playerName}>
                        <td className="py-2 pr-2 font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {bw.playerName}
                          {bw.playerName === inn.currentBowler && (
                            <span className="ml-0.5 text-light-primary dark:text-dark-primary">*</span>
                          )}
                        </td>
                        <td className="py-2 px-1.5 text-right font-mono tabular-nums">
                          {formatOvers(bw.balls)}
                        </td>
                        <td className="py-2 px-1.5 text-right font-mono tabular-nums">
                          {bw.runsConceded}
                        </td>
                        <td className="py-2 px-1.5 text-right font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary">
                          {bw.wickets}
                        </td>
                        <td className="py-2 pl-1.5 text-right font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {calcEconomy(bw.runsConceded, bw.balls)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : inn.ballLog.length === 0 ? (
            <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant py-6 text-center">
              Tap a run button or extra on the scoring keypad to record the first ball.
            </p>
          ) : (
            <div className="max-h-[380px] overflow-y-auto flex flex-col divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
              {inn.ballLog.map((ev) => (
                <div key={ev.id} className="py-2.5 flex items-start gap-3">
                  <span className="font-mono text-[12px] font-semibold tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant w-10 shrink-0 pt-0.5">
                    {ev.overNumber - 1}.{ev.ballInOver}
                  </span>
                  <span
                    className={`min-w-[30px] h-6 px-1.5 rounded-[4px] font-mono text-[11px] font-bold tabular-nums inline-flex items-center justify-center shrink-0 ${
                      ev.isWicket
                        ? 'bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error'
                        : ev.displayCode === '4' || ev.displayCode === '6' || ev.displayCode === '8' || ev.displayCode === '12'
                          ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                          : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {ev.displayCode}
                  </span>
                  <p className="font-body text-[13px] leading-[18px] text-light-on-surface dark:text-dark-on-surface">
                    {ev.commentary}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Active Gully Rules Reference */}
        <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-4 flex flex-col gap-2">
          <h3 className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Active Match Rules
          </h3>
          <p className="font-body text-[13px] text-light-on-surface dark:text-dark-on-surface leading-[20px]">
            {[
              `${match.config.playersPerSide}v${match.config.playersPerSide}`,
              `${match.config.oversPerInnings} Overs`,
              match.config.rules.oneTipOneHand ? '1-Tip 1-Hand' : null,
              match.config.rules.lastManStands ? 'Last Man Stands' : null,
              match.config.rules.wallBounceFour ? 'Wall = 4' : null,
              match.config.rules.noBallFreeHit ? 'NB Free Hit' : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </section>
      </aside>

      {/* Wicket Dismissal Modal */}
      {showWicketSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Record Wicket"
        >
          <div className="w-full sm:max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-t-[16px] sm:rounded-[12px] p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-[18px] font-bold text-light-on-surface dark:text-dark-on-surface">
                Record Dismissal
              </h3>
              <button
                type="button"
                onClick={() => setShowWicketSheet(false)}
                className="w-9 h-9 rounded-[6px] flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {inn.nonStriker && (
              <div className="grid grid-cols-2 gap-2 p-1 bg-light-surface-container-low dark:bg-dark-surface-container rounded-[6px]">
                <button
                  type="button"
                  onClick={() => setDismissalEnd('striker')}
                  className={`min-h-[38px] px-2 rounded-[4px] font-label text-[12px] font-semibold truncate cursor-pointer ${
                    dismissalEnd === 'striker'
                      ? 'bg-light-error dark:bg-dark-error text-white dark:text-dark-on-error'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  Striker: {inn.striker}
                </button>
                <button
                  type="button"
                  onClick={() => setDismissalEnd('non_striker')}
                  className={`min-h-[38px] px-2 rounded-[4px] font-label text-[12px] font-semibold truncate cursor-pointer ${
                    dismissalEnd === 'non_striker'
                      ? 'bg-light-error dark:bg-dark-error text-white dark:text-dark-on-error'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  Non-Striker: {inn.nonStriker}
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {availableDismissals.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => {
                    onRecordDelivery({
                      type: 'wicket',
                      dismissalKind: kind,
                      dismissedEnd: dismissalEnd,
                    });
                    setShowWicketSheet(false);
                    setDismissalEnd('striker');
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-error dark:hover:border-dark-error font-label text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface cursor-pointer"
                >
                  {kind}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Extra Runs Quick Selector (Wide / No-Ball / Bye) */}
      {showExtraRunsPrompt && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Extra Runs"
        >
          <div className="w-full sm:max-w-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-t-[16px] sm:rounded-[12px] p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-[18px] font-bold">
                {showExtraRunsPrompt === 'wide'
                  ? 'Wide — Additional Runs?'
                  : showExtraRunsPrompt === 'no_ball'
                    ? 'No Ball — Runs Off Bat?'
                    : 'Byes Scored'}
              </h3>
              <button
                type="button"
                onClick={() => setShowExtraRunsPrompt(null)}
                className="w-9 h-9 rounded-[6px] flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {(showExtraRunsPrompt === 'bye' ? [1, 2, 3, 4] : [0, 1, 2, 4, 6]).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    onRecordDelivery({ type: showExtraRunsPrompt, runs: val });
                    setShowExtraRunsPrompt(null);
                  }}
                  className="min-h-[48px] rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-primary font-mono text-[16px] font-bold tabular-nums cursor-pointer"
                >
                  {showExtraRunsPrompt === 'bye' ? `B${val}` : `+${val}`}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bowler Picker Modal */}
      {showBowlerModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Select Bowler"
        >
          <div className="w-full max-w-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[12px] p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-[18px] font-bold">Select Bowler</h3>
              <button
                type="button"
                onClick={() => setShowBowlerModal(false)}
                className="w-9 h-9 rounded-[6px] flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
              {inn.bowlingLineup.map((name) => {
                const stats = inn.bowlers[name];
                const isCurrent = name === inn.currentBowler;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      onChangeBowler(name);
                      setShowBowlerModal(false);
                    }}
                    className={`min-h-[44px] px-3.5 py-2 rounded-[6px] border flex items-center justify-between text-left cursor-pointer ${
                      isCurrent
                        ? 'border-light-primary dark:border-dark-primary bg-light-surface-container dark:bg-dark-surface-container-high'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container'
                    }`}
                  >
                    <span className="font-body text-[14px] font-semibold">{name}</span>
                    <span className="font-mono text-[12px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {stats ? `${stats.wickets}-${stats.runsConceded} (${formatOvers(stats.balls)})` : '0-0 (0.0)'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Batter Picker Modal */}
      {showBatterModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Select Striker"
        >
          <div className="w-full max-w-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[12px] p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-[18px] font-bold">Select Striker</h3>
              <button
                type="button"
                onClick={() => setShowBatterModal(false)}
                className="w-9 h-9 rounded-[6px] flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
              {inn.battingLineup.map((name) => {
                const stats = inn.batters[name];
                const isOut = Boolean(stats?.isOut);
                return (
                  <button
                    key={name}
                    type="button"
                    disabled={isOut || name === inn.nonStriker}
                    onClick={() => {
                      onChangeStriker(name);
                      setShowBatterModal(false);
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between text-left disabled:opacity-45 cursor-pointer"
                  >
                    <span className="font-body text-[14px] font-semibold">{name}</span>
                    <span className="font-mono text-[12px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isOut
                        ? `OUT · ${stats.runs} (${stats.balls})`
                        : stats
                          ? `${stats.runs} (${stats.balls}) · SR ${calcStrikeRate(stats.runs, stats.balls)}`
                          : 'Yet to bat'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
