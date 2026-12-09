import React, { useState } from 'react';
import { DEFAULT_MATCH_CONFIG } from '../data/defaults';
import { GullyRules, MatchConfig } from '../types/cricket';

interface MatchSetupViewProps {
  initialConfig?: MatchConfig;
  onCancel: () => void;
  onStartMatch: (config: MatchConfig) => void;
}

const RULE_DESCRIPTIONS: {
  key: keyof GullyRules;
  title: string;
  description: string;
}[] = [
  {
    key: 'oneTipOneHand',
    title: 'One-Tip One-Hand Out',
    description: 'Enables single-bounce one-handed catches in the Wicket dismissal sheet.',
  },
  {
    key: 'lastManStands',
    title: 'Last Man Stands',
    description: 'Final batter continues batting solo until bowled or run out.',
  },
  {
    key: 'wallBounceFour',
    title: 'Wall Bounce = 4 Runs',
    description: 'Side or back wall deflections score 4 runs for box/gully pitches.',
  },
  {
    key: 'directRoofOut',
    title: 'Direct Roof / Fence Out',
    description: 'Adds Direct Wall/Roof Out option to the dismissal menu.',
  },
  {
    key: 'noBallFreeHit',
    title: 'No-Ball Free Hit',
    description: 'Next delivery after a No-Ball automatically locks out bowler dismissals.',
  },
  {
    key: 'wideRebowl',
    title: 'Re-bowl Wides',
    description: 'Wides award 1 extra run and do not consume a legal ball in the over.',
  },
];

export const MatchSetupView: React.FC<MatchSetupViewProps> = ({
  initialConfig,
  onCancel,
  onStartMatch,
}) => {
  const base = initialConfig || DEFAULT_MATCH_CONFIG;
  const tossSectionRef = React.useRef<HTMLElement | null>(null);

  const [teamAName, setTeamAName] = useState(base.teamAName);
  const [teamBName, setTeamBName] = useState(base.teamBName);
  const [playersPerSide, setPlayersPerSide] = useState(base.playersPerSide);
  const [oversPerInnings, setOversPerInnings] = useState(base.oversPerInnings);
  const [rules, setRules] = useState<GullyRules>(base.rules);
  const [teamAPlayers, setTeamAPlayers] = useState<string[]>(() =>
    Array.from({ length: 11 }, (_, i) => base.teamAPlayers[i] || '')
  );
  const [teamBPlayers, setTeamBPlayers] = useState<string[]>(() =>
    Array.from({ length: 11 }, (_, i) => base.teamBPlayers[i] || '')
  );
  const [teamACaptainIndex, setTeamACaptainIndex] = useState<number>(() => {
    if (!base.teamACaptain) return 0;
    const found = base.teamAPlayers.indexOf(base.teamACaptain);
    return found >= 0 ? found : 0;
  });
  const [teamBCaptainIndex, setTeamBCaptainIndex] = useState<number>(() => {
    if (!base.teamBCaptain) return 0;
    const found = base.teamBPlayers.indexOf(base.teamBCaptain);
    return found >= 0 ? found : 0;
  });

  // Interactive Coin Toss state
  const [callingTeam, setCallingTeam] = useState<'A' | 'B'>('A');
  const [calledSide, setCalledSide] = useState<'heads' | 'tails'>('heads');
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipCount, setFlipCount] = useState(0);
  const [coinOutcome, setCoinOutcome] = useState<'heads' | 'tails' | null>(null);
  const [tossWinner, setTossWinner] = useState<'A' | 'B' | null>(null);
  const [tossDecision, setTossDecision] = useState<'bat' | 'bowl' | null>(null);
  const [tossError, setTossError] = useState<string | null>(null);

  const flipTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    if (teamACaptainIndex >= playersPerSide) {
      setTeamACaptainIndex(0);
    }
    if (teamBCaptainIndex >= playersPerSide) {
      setTeamBCaptainIndex(0);
    }
  }, [playersPerSide, teamACaptainIndex, teamBCaptainIndex]);

  const toggleRule = (key: keyof GullyRules) => {
    setRules((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handlePlayerNameChange = (side: 'A' | 'B', index: number, value: string) => {
    if (side === 'A') {
      setTeamAPlayers((prev) => prev.map((n, i) => (i === index ? value : n)));
    } else {
      setTeamBPlayers((prev) => prev.map((n, i) => (i === index ? value : n)));
    }
  };

  const handleTossCoin = () => {
    if (isFlipping) return;
    setTossError(null);
    setTossDecision(null);
    setTossWinner(null);
    setIsFlipping(true);

    const outcome: 'heads' | 'tails' = Math.random() < 0.5 ? 'heads' : 'tails';
    setCoinOutcome(outcome);
    setFlipCount((c) => c + 1);

    flipTimerRef.current = window.setTimeout(() => {
      const winner: 'A' | 'B' =
        outcome === calledSide ? callingTeam : callingTeam === 'A' ? 'B' : 'A';
      setTossWinner(winner);
      setIsFlipping(false);
    }, 1150);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tossWinner) {
      setTossError('Toss the coin first to decide who wins the toss.');
      tossSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!tossDecision) {
      setTossError('Choose whether the toss winner will bat first or bowl first.');
      tossSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const cleanA = teamAPlayers
      .slice(0, playersPerSide)
      .map((name, i) => name.trim() || `Team A #${i + 1}`);
    const cleanB = teamBPlayers
      .slice(0, playersPerSide)
      .map((name, i) => name.trim() || `Team B #${i + 1}`);

    const safeCapAIdx = teamACaptainIndex < playersPerSide ? teamACaptainIndex : 0;
    const safeCapBIdx = teamBCaptainIndex < playersPerSide ? teamBCaptainIndex : 0;

    onStartMatch({
      teamAName: teamAName.trim() || 'Team A',
      teamBName: teamBName.trim() || 'Team B',
      playersPerSide,
      oversPerInnings,
      tossWinner,
      tossDecision,
      teamAPlayers: cleanA,
      teamBPlayers: cleanB,
      teamACaptain: cleanA[safeCapAIdx],
      teamBCaptain: cleanB[safeCapBIdx],
      rules,
    });
  };

  const displayTeamA = teamAName.trim() || 'Team A';
  const displayTeamB = teamBName.trim() || 'Team B';
  const captainAName =
    (teamAPlayers[teamACaptainIndex < playersPerSide ? teamACaptainIndex : 0] || '').trim() ||
    'Player 1';
  const captainBName =
    (teamBPlayers[teamBCaptainIndex < playersPerSide ? teamBCaptainIndex : 0] || '').trim() ||
    'Player 1';
  const winnerName = tossWinner === 'A' ? displayTeamA : tossWinner === 'B' ? displayTeamB : null;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
        <div>
          <h1 className="font-headline text-[26px] leading-[32px] font-bold text-light-on-surface dark:text-dark-on-surface">
            Match Setup &amp; Gully Rules
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Configure squad size (1 to 11), lineups, coin toss, and active street cricket rules.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[14px] font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:opacity-90 font-label text-[14px] font-semibold cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              play_arrow
            </span>
            <span>Start Match</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols: 1. Teams & Format -> 2. Playing Lineups -> 3. Coin Toss */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* 1. Teams & Format Card */}
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-5 flex flex-col gap-5">
            <h2 className="font-headline text-[18px] font-bold text-light-on-surface dark:text-dark-on-surface">
              Teams &amp; Format
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Team A Name
                </span>
                <input
                  type="text"
                  value={teamAName}
                  onChange={(e) => setTeamAName(e.target.value)}
                  required
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant focus:border-light-primary dark:focus:border-dark-primary rounded-[6px] px-3 py-2.5 text-[14px] font-body text-light-on-surface dark:text-dark-on-surface focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Team B Name
                </span>
                <input
                  type="text"
                  value={teamBName}
                  onChange={(e) => setTeamBName(e.target.value)}
                  required
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant focus:border-light-primary dark:focus:border-dark-primary rounded-[6px] px-3 py-2.5 text-[14px] font-body text-light-on-surface dark:text-dark-on-surface focus:outline-none"
                />
              </label>
            </div>

            {/* Players per Side & Overs Steppers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2 bg-light-surface-container-low dark:bg-dark-surface-container rounded-[8px] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-label text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                    Players per side
                  </span>
                  <span className="font-mono text-[16px] font-bold tabular-nums text-light-primary dark:text-dark-primary">
                    {playersPerSide}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPlayersPerSide((p) => Math.max(1, p - 1))}
                    aria-label="Decrease players per side"
                    className="w-11 h-10 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-mono font-bold text-[18px] cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={11}
                    value={playersPerSide}
                    onChange={(e) => setPlayersPerSide(Number(e.target.value))}
                    aria-label="Players per side slider"
                    className="flex-1 accent-light-primary dark:accent-dark-primary cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setPlayersPerSide((p) => Math.min(11, p + 1))}
                    aria-label="Increase players per side"
                    className="w-11 h-10 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-mono font-bold text-[18px] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2 bg-light-surface-container-low dark:bg-dark-surface-container rounded-[8px] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-label text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                    Overs per innings
                  </span>
                  <span className="font-mono text-[16px] font-bold tabular-nums text-light-secondary dark:text-dark-secondary">
                    {oversPerInnings}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOversPerInnings((o) => Math.max(1, o - 1))}
                    aria-label="Decrease overs"
                    className="w-11 h-10 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-mono font-bold text-[18px] cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={20}
                    value={oversPerInnings}
                    onChange={(e) => setOversPerInnings(Number(e.target.value))}
                    aria-label="Overs per innings slider"
                    className="flex-1 accent-light-secondary dark:accent-dark-secondary cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setOversPerInnings((o) => Math.min(20, o + 1))}
                    aria-label="Increase overs"
                    className="w-11 h-10 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-mono font-bold text-[18px] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Squad Lineups */}
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-[18px] font-bold text-light-on-surface dark:text-dark-on-surface">
                Playing Lineups ({playersPerSide} per side)
              </h2>
              <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Edit names &amp; assign captain (C)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Team A Lineup + Captain Column */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-label text-[13px] font-semibold text-light-primary dark:text-dark-primary truncate">
                    {displayTeamA}
                  </h3>
                  <span className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    C: {captainAName}
                  </span>
                </div>

                <div className="flex items-center gap-2 px-0.5 text-[11px] font-label font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="w-6 text-right">#</span>
                  <span className="flex-1">Player</span>
                  <span className="w-14 text-center">Captain</span>
                </div>

                {Array.from({ length: playersPerSide }, (_, idx) => {
                  const isCaptain = teamACaptainIndex === idx;
                  return (
                    <div key={`a-${idx}`} className="flex items-center gap-2">
                      <span className="w-6 font-mono text-[12px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={teamAPlayers[idx] || ''}
                        onChange={(e) => handlePlayerNameChange('A', idx, e.target.value)}
                        placeholder={`Player ${idx + 1}`}
                        className="flex-1 min-w-0 bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant focus:border-light-primary dark:focus:border-dark-primary rounded-[6px] px-2.5 py-1.5 text-[13px] font-body text-light-on-surface dark:text-dark-on-surface focus:outline-none"
                      />
                      <div className="w-14 flex justify-center shrink-0">
                        <button
                          type="button"
                          onClick={() => setTeamACaptainIndex(idx)}
                          aria-pressed={isCaptain}
                          aria-label={`Assign ${teamAPlayers[idx] || `Player ${idx + 1}`} as ${displayTeamA} captain`}
                          title={isCaptain ? 'Team Captain' : 'Make Captain'}
                          className={`w-10 h-9 rounded-[6px] border font-label text-[12px] font-bold transition-colors cursor-pointer ${
                            isCaptain
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                              : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary hover:text-light-primary dark:hover:text-dark-primary'
                          }`}
                        >
                          C
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Team B Lineup + Captain Column */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-label text-[13px] font-semibold text-light-secondary dark:text-dark-secondary truncate">
                    {displayTeamB}
                  </h3>
                  <span className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    C: {captainBName}
                  </span>
                </div>

                <div className="flex items-center gap-2 px-0.5 text-[11px] font-label font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="w-6 text-right">#</span>
                  <span className="flex-1">Player</span>
                  <span className="w-14 text-center">Captain</span>
                </div>

                {Array.from({ length: playersPerSide }, (_, idx) => {
                  const isCaptain = teamBCaptainIndex === idx;
                  return (
                    <div key={`b-${idx}`} className="flex items-center gap-2">
                      <span className="w-6 font-mono text-[12px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={teamBPlayers[idx] || ''}
                        onChange={(e) => handlePlayerNameChange('B', idx, e.target.value)}
                        placeholder={`Player ${idx + 1}`}
                        className="flex-1 min-w-0 bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant focus:border-light-secondary dark:focus:border-dark-secondary rounded-[6px] px-2.5 py-1.5 text-[13px] font-body text-light-on-surface dark:text-dark-on-surface focus:outline-none"
                      />
                      <div className="w-14 flex justify-center shrink-0">
                        <button
                          type="button"
                          onClick={() => setTeamBCaptainIndex(idx)}
                          aria-pressed={isCaptain}
                          aria-label={`Assign ${teamBPlayers[idx] || `Player ${idx + 1}`} as ${displayTeamB} captain`}
                          title={isCaptain ? 'Team Captain' : 'Make Captain'}
                          className={`w-10 h-9 rounded-[6px] border font-label text-[12px] font-bold transition-colors cursor-pointer ${
                            isCaptain
                              ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary border-transparent'
                              : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:border-light-secondary dark:hover:border-dark-secondary hover:text-light-secondary dark:hover:text-dark-secondary'
                          }`}
                        >
                          C
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 3. Match Coin Toss (After Lineups, Before Gully Rules) */}
          <section
            ref={tossSectionRef}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-5 flex flex-col gap-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary"
                  aria-hidden="true"
                >
                  monetization_on
                </span>
                <h2 className="font-headline text-[18px] font-bold text-light-on-surface dark:text-dark-on-surface">
                  Coin Toss
                </h2>
              </div>
              <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {tossWinner
                  ? `${winnerName} won the toss`
                  : 'Call Heads or Tails, then flip'}
              </span>
            </div>

            {/* Calling Team & Call Side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Captain Calling
                </span>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-light-surface-container-low dark:bg-dark-surface-container rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    type="button"
                    disabled={isFlipping}
                    onClick={() => setCallingTeam('A')}
                    className={`min-h-[42px] px-2.5 py-1 rounded-[4px] font-label text-[12px] font-semibold transition-colors cursor-pointer disabled:opacity-60 flex flex-col items-center justify-center leading-tight ${
                      callingTeam === 'A'
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    <span className="truncate max-w-full">{captainAName} (C)</span>
                    <span className="text-[10px] opacity-80 truncate max-w-full">{displayTeamA}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isFlipping}
                    onClick={() => setCallingTeam('B')}
                    className={`min-h-[42px] px-2.5 py-1 rounded-[4px] font-label text-[12px] font-semibold transition-colors cursor-pointer disabled:opacity-60 flex flex-col items-center justify-center leading-tight ${
                      callingTeam === 'B'
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    <span className="truncate max-w-full">{captainBName} (C)</span>
                    <span className="text-[10px] opacity-80 truncate max-w-full">{displayTeamB}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Toss Call
                </span>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-light-surface-container-low dark:bg-dark-surface-container rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    type="button"
                    disabled={isFlipping}
                    onClick={() => setCalledSide('heads')}
                    className={`min-h-[40px] px-3 rounded-[4px] font-label text-[13px] font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                      calledSide === 'heads'
                        ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    Heads
                  </button>
                  <button
                    type="button"
                    disabled={isFlipping}
                    onClick={() => setCalledSide('tails')}
                    className={`min-h-[40px] px-3 rounded-[4px] font-label text-[13px] font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                      calledSide === 'tails'
                        ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    Tails
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive 3D Coin Stage */}
            <div className="bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-5 flex flex-col sm:flex-row items-center justify-between gap-5">
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={handleTossCoin}
                  disabled={isFlipping}
                  aria-label="Flip toss coin"
                  className="coin-scene w-24 h-24 shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-light-primary rounded-full disabled:cursor-wait"
                >
                  <div
                    key={flipCount}
                    className={`coin-disc relative w-full h-full rounded-full ${
                      isFlipping && coinOutcome === 'heads'
                        ? 'coin-flip-heads'
                        : isFlipping && coinOutcome === 'tails'
                          ? 'coin-flip-tails'
                          : coinOutcome === 'tails'
                            ? 'coin-resting-tails'
                            : 'coin-resting-heads'
                    }`}
                  >
                    {/* Heads Face */}
                    <div className="coin-face absolute inset-0 rounded-full bg-gradient-to-br from-[#D97706] via-[#B45309] to-[#781F00] border-[3px] border-[#FDE68A] shadow-md flex flex-col items-center justify-center text-[#FFF8F6]">
                      <span className="font-headline text-[24px] leading-none font-extrabold tracking-tight">
                        H
                      </span>
                      <span className="font-label text-[10px] font-bold tracking-wider mt-0.5 uppercase">
                        Heads
                      </span>
                    </div>

                    {/* Tails Face */}
                    <div className="coin-face coin-face-back absolute inset-0 rounded-full bg-gradient-to-br from-[#00897B] via-[#006A61] to-[#004D40] border-[3px] border-[#86F2E4] shadow-md flex flex-col items-center justify-center text-[#FFF8F6]">
                      <span className="font-headline text-[24px] leading-none font-extrabold tracking-tight">
                        T
                      </span>
                      <span className="font-label text-[10px] font-bold tracking-wider mt-0.5 uppercase">
                        Tails
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex flex-col gap-1">
                  <p className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isFlipping
                      ? 'Coin is in the air…'
                      : tossWinner && coinOutcome
                        ? `It landed on ${coinOutcome === 'heads' ? 'Heads' : 'Tails'}!`
                        : 'Ready for the Toss'}
                  </p>
                  <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isFlipping
                      ? `${callingTeam === 'A' ? displayTeamA : displayTeamB} called ${calledSide === 'heads' ? 'Heads' : 'Tails'}.`
                      : tossWinner
                        ? `${winnerName} won the toss. Choose batting or bowling below.`
                        : `${callingTeam === 'A' ? displayTeamA : displayTeamB} calls ${calledSide === 'heads' ? 'Heads' : 'Tails'}. Tap the coin or button to toss.`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleTossCoin}
                disabled={isFlipping}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:opacity-90 font-label text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  autorenew
                </span>
                <span>{isFlipping ? 'Tossing…' : tossWinner ? 'Re-Toss' : 'Toss Coin'}</span>
              </button>
            </div>

            {/* Post-Toss Decision: Choose Batting or Bowling */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {tossWinner
                    ? `${winnerName} elects to:`
                    : 'Choose Batting or Bowling (unlocked after toss)'}
                </span>
                {tossWinner && tossDecision && (
                  <span className="font-label text-[12px] font-semibold text-light-secondary dark:text-dark-secondary">
                    {winnerName} chose to {tossDecision === 'bat' ? 'Bat First' : 'Bowl First'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!tossWinner || isFlipping}
                  onClick={() => {
                    setTossDecision('bat');
                    setTossError(null);
                  }}
                  className={`min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[6px] border font-label text-[14px] font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    tossDecision === 'bat'
                      ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary border-transparent'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-light-secondary dark:hover:border-dark-secondary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    sports_cricket
                  </span>
                  <span>Bat First</span>
                </button>

                <button
                  type="button"
                  disabled={!tossWinner || isFlipping}
                  onClick={() => {
                    setTossDecision('bowl');
                    setTossError(null);
                  }}
                  className={`min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[6px] border font-label text-[14px] font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    tossDecision === 'bowl'
                      ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary border-transparent'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-light-secondary dark:hover:border-dark-secondary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    sports_baseball
                  </span>
                  <span>Bowl First</span>
                </button>
              </div>

              {tossError && (
                <div
                  role="alert"
                  className="rounded-[6px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-3 py-2 flex items-center gap-2 text-[12px] font-label font-semibold"
                >
                  <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                    info
                  </span>
                  <span>{tossError}</span>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right 5 cols: 4. Custom Gully Rules */}
        <aside className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary" aria-hidden="true">
              tune
            </span>
            <h2 className="font-headline text-[18px] font-bold text-light-on-surface dark:text-dark-on-surface">
              Custom Gully Rules
            </h2>
          </div>

          <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
            {RULE_DESCRIPTIONS.map((rule) => {
              const active = rules[rule.key];
              return (
                <button
                  key={rule.key}
                  type="button"
                  onClick={() => toggleRule(rule.key)}
                  role="switch"
                  aria-checked={active}
                  className="py-3.5 first:pt-1 last:pb-1 flex items-start justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-body text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {rule.title}
                    </span>
                    <span className="font-body text-[12px] leading-[17px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {rule.description}
                    </span>
                  </div>

                  <span
                    className={`mt-0.5 w-11 h-6 rounded-full p-0.5 shrink-0 transition-colors flex items-center ${
                      active
                        ? 'bg-light-secondary dark:bg-dark-secondary justify-end'
                        : 'bg-light-outline-variant dark:bg-dark-outline-variant justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </form>
  );
};
