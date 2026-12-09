import {
  BallEvent,
  BatterInningsStats,
  BowlerInningsStats,
  DismissalKind,
  InningsState,
  MatchConfig,
  MatchState,
  OverChallenge,
  PlayerProfile,
} from '../types/cricket';

export function formatOvers(legalBalls: number): string {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function calcRunRate(runs: number, legalBalls: number): string {
  if (legalBalls === 0) return '0.00';
  return ((runs / legalBalls) * 6).toFixed(2);
}

export function calcStrikeRate(runs: number, balls: number): string {
  if (balls === 0) return '0.0';
  return ((runs / balls) * 100).toFixed(1);
}

export function calcEconomy(runs: number, legalBalls: number): string {
  if (legalBalls === 0) return '0.00';
  return ((runs / legalBalls) * 6).toFixed(2);
}

function createBatterEntry(name: string): BatterInningsStats {
  return {
    playerName: name,
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    isOut: false,
  };
}

function createBowlerEntry(name: string): BowlerInningsStats {
  return {
    playerName: name,
    balls: 0,
    maidens: 0,
    runsConceded: 0,
    wickets: 0,
    currentOverRuns: 0,
  };
}

export function createInnings(
  inningsNumber: 1 | 2,
  battingTeam: string,
  bowlingTeam: string,
  battingLineup: string[],
  bowlingLineup: string[],
  initialChallenge: OverChallenge | null = null
): InningsState {
  const striker = battingLineup[0] || 'Batter 1';
  const nonStriker = battingLineup.length > 1 ? battingLineup[1] : null;
  const bowler = bowlingLineup[0] || 'Bowler 1';

  const batters: Record<string, BatterInningsStats> = {
    [striker]: createBatterEntry(striker),
  };
  if (nonStriker) {
    batters[nonStriker] = createBatterEntry(nonStriker);
  }

  return {
    inningsNumber,
    battingTeam,
    bowlingTeam,
    battingLineup,
    bowlingLineup,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extras: { wides: 0, noBalls: 0, byes: 0 },
    striker,
    nonStriker,
    currentBowler: bowler,
    nextBatterIndex: nonStriker ? 2 : 1,
    batters,
    bowlers: {
      [bowler]: createBowlerEntry(bowler),
    },
    currentOverEvents: [],
    ballLog: [],
    activeChallenge: initialChallenge,
    isFreeHitNext: false,
    needsNewBowler: false,
    isComplete: false,
  };
}

export function createMatchFromConfig(config: MatchConfig): MatchState {
  const teamABatsFirst =
    (config.tossWinner === 'A' && config.tossDecision === 'bat') ||
    (config.tossWinner === 'B' && config.tossDecision === 'bowl');

  const battingTeam = teamABatsFirst ? config.teamAName : config.teamBName;
  const bowlingTeam = teamABatsFirst ? config.teamBName : config.teamAName;
  const battingLineup = (teamABatsFirst ? config.teamAPlayers : config.teamBPlayers).slice(
    0,
    config.playersPerSide
  );
  const bowlingLineup = (teamABatsFirst ? config.teamBPlayers : config.teamAPlayers).slice(
    0,
    config.playersPerSide
  );

  const firstInnings = createInnings(
    1,
    battingTeam,
    bowlingTeam,
    battingLineup,
    bowlingLineup,
    null
  );

  return {
    id: `match-${Date.now()}`,
    createdAt: new Date().toISOString(),
    config,
    status: 'in_progress',
    currentInningsIndex: 0,
    innings: [firstInnings],
  };
}

export interface DeliveryInput {
  type: 'runs' | 'wide' | 'no_ball' | 'bye' | 'wicket';
  runs?: number;
  dismissalKind?: DismissalKind;
  dismissedEnd?: 'striker' | 'non_striker';
}

export function recordDelivery(match: MatchState, input: DeliveryInput): MatchState {
  if (match.status !== 'in_progress') return match;

  const cloned: MatchState = JSON.parse(JSON.stringify(match));
  const inn = cloned.innings[cloned.currentInningsIndex];
  if (!inn || inn.isComplete) return match;

  const { rules, oversPerInnings, playersPerSide } = cloned.config;
  const maxLegalBalls = oversPerInnings * 6;
  const maxWickets = rules.lastManStands ? playersPerSide : Math.max(1, playersPerSide - 1);

  const strikerName = inn.striker;
  const bowlerName = inn.currentBowler;
  if (!inn.batters[strikerName]) inn.batters[strikerName] = createBatterEntry(strikerName);
  if (!inn.bowlers[bowlerName]) inn.bowlers[bowlerName] = createBowlerEntry(bowlerName);

  const strikerStats = inn.batters[strikerName];
  const bowlerStats = inn.bowlers[bowlerName];

  const overNum = Math.floor(inn.legalBalls / 6) + 1;
  const ballInOverBefore = inn.legalBalls % 6;

  let isLegal = true;
  let runsOffBat = 0;
  let extraRuns = 0;
  let totalRunsDelta = 0;
  let extraType: 'wide' | 'no_ball' | 'bye' | undefined;
  let isWicket = false;
  let displayCode = '•';
  let commentary = '';
  const challenge = inn.activeChallenge;

  if (input.type === 'wide') {
    isLegal = !rules.wideRebowl;
    extraType = 'wide';
    const extraRunVal = 1 + (input.runs || 0);
    extraRuns = extraRunVal;
    totalRunsDelta = extraRunVal;
    inn.extras.wides += extraRunVal;
    bowlerStats.runsConceded += extraRunVal;
    bowlerStats.currentOverRuns += extraRunVal;
    displayCode = extraRunVal > 1 ? `WD+${extraRunVal - 1}` : 'WD';
    commentary = `${bowlerName} to ${strikerName}, WIDE! ${extraRunVal} extra${extraRunVal > 1 ? 's' : ''}.`;
    if ((input.runs || 0) % 2 === 1 && inn.nonStriker) {
      const temp = inn.striker;
      inn.striker = inn.nonStriker;
      inn.nonStriker = temp;
    }
  } else if (input.type === 'no_ball') {
    isLegal = false;
    extraType = 'no_ball';
    const batRun = input.runs || 0;
    runsOffBat = batRun;
    extraRuns = 1;
    totalRunsDelta = 1 + batRun;
    inn.extras.noBalls += 1;
    strikerStats.runs += batRun;
    strikerStats.balls += 1;
    if (batRun === 4) strikerStats.fours += 1;
    if (batRun === 6) strikerStats.sixes += 1;
    bowlerStats.runsConceded += 1 + batRun;
    bowlerStats.currentOverRuns += 1 + batRun;
    if (rules.noBallFreeHit) {
      inn.isFreeHitNext = true;
    }
    displayCode = batRun > 0 ? `NB+${batRun}` : 'NB';
    commentary = `${bowlerName} to ${strikerName}, NO BALL! ${batRun > 0 ? `${batRun} off the bat.` : ''}${rules.noBallFreeHit ? ' Free Hit coming up!' : ''}`;
    if (batRun % 2 === 1 && inn.nonStriker) {
      const temp = inn.striker;
      inn.striker = inn.nonStriker;
      inn.nonStriker = temp;
    }
  } else if (input.type === 'bye') {
    isLegal = true;
    extraType = 'bye';
    const byeRuns = input.runs || 1;
    extraRuns = byeRuns;
    totalRunsDelta = byeRuns;
    inn.extras.byes += byeRuns;
    strikerStats.balls += 1;
    displayCode = `B${byeRuns}`;
    commentary = `${bowlerName} to ${strikerName}, ${byeRuns} bye${byeRuns > 1 ? 's' : ''} sneaked.`;
    if (byeRuns % 2 === 1 && inn.nonStriker) {
      const temp = inn.striker;
      inn.striker = inn.nonStriker;
      inn.nonStriker = temp;
    }
  } else if (input.type === 'wicket') {
    isLegal = true;
    const kind = input.dismissalKind || 'Caught';
    const freeHitActive = inn.isFreeHitNext || challenge?.effectType === 'free_hit_over';

    if (freeHitActive && kind !== 'Run Out') {
      strikerStats.balls += 1;
      displayCode = 'FH•';
      commentary = `${bowlerName} to ${strikerName}, ${kind} denied! It was a Free Hit.`;
    } else {
      isWicket = true;
      strikerStats.balls += 1;
      const dismissedEnd = input.dismissedEnd || 'striker';
      const dismissedName =
        dismissedEnd === 'non_striker' && inn.nonStriker ? inn.nonStriker : inn.striker;

      if (!inn.batters[dismissedName]) {
        inn.batters[dismissedName] = createBatterEntry(dismissedName);
      }
      inn.batters[dismissedName].isOut = true;
      inn.batters[dismissedName].dismissalText =
        kind === 'Run Out'
          ? 'Run Out'
          : kind === 'One-Tip One-Hand'
            ? `1T1H b ${bowlerName}`
            : kind === 'Direct Wall Out'
              ? `Wall Out b ${bowlerName}`
              : `${kind} b ${bowlerName}`;

      if (kind !== 'Run Out') {
        bowlerStats.wickets += 1;
      }
      inn.wickets += 1;
      displayCode = 'W';
      commentary = `WICKET! ${dismissedName} is out (${kind})!`;

      // Bring in next batter if available
      if (inn.wickets < maxWickets) {
        const nextBatter = inn.battingLineup[inn.nextBatterIndex];
        if (nextBatter) {
          inn.nextBatterIndex += 1;
          inn.batters[nextBatter] = createBatterEntry(nextBatter);
          if (dismissedEnd === 'non_striker' && inn.nonStriker) {
            inn.nonStriker = nextBatter;
          } else {
            inn.striker = nextBatter;
          }
        } else if (rules.lastManStands) {
          // Last man stands alone at striker end
          if (dismissedEnd === 'striker' && inn.nonStriker) {
            inn.striker = inn.nonStriker;
            inn.nonStriker = null;
          } else {
            inn.nonStriker = null;
          }
        }
      }
    }
    inn.isFreeHitNext = false;
  } else {
    // Standard runs off bat
    isLegal = true;
    const baseRuns = input.runs || 0;
    let effectiveRuns = baseRuns;
    let challengeNote = '';

    if (challenge) {
      if (challenge.effectType === 'double_boundaries' && (baseRuns === 4 || baseRuns === 6)) {
        effectiveRuns = baseRuns * 2;
        challengeNote = ' (2x Boundary Challenge!)';
      } else if (challenge.effectType === 'sixer_bonus' && baseRuns === 6) {
        effectiveRuns = 8;
        challengeNote = ' (+2 Sixer Jackpot!)';
      } else if (challenge.effectType === 'mystery_joker' && (baseRuns === 2 || baseRuns === 3)) {
        effectiveRuns = baseRuns * 2;
        challengeNote = ' (Joker 2x Runs!)';
      } else if (challenge.effectType === 'dot_penalty' && baseRuns === 0) {
        effectiveRuns = -1;
        challengeNote = ' (Dot Ball -1 Penalty!)';
      }
    }

    runsOffBat = Math.max(0, effectiveRuns);
    totalRunsDelta = effectiveRuns;
    strikerStats.balls += 1;
    strikerStats.runs += Math.max(0, effectiveRuns);
    if (baseRuns === 4) strikerStats.fours += 1;
    if (baseRuns === 6) strikerStats.sixes += 1;

    bowlerStats.runsConceded += Math.max(0, effectiveRuns);
    bowlerStats.currentOverRuns += Math.max(0, effectiveRuns);
    inn.isFreeHitNext = false;

    if (baseRuns === 0) {
      displayCode = effectiveRuns < 0 ? '-1' : '•';
      commentary = `${bowlerName} to ${strikerName}, dot ball.${challengeNote}`;
    } else if (baseRuns === 4) {
      displayCode = effectiveRuns > 4 ? `${effectiveRuns}` : '4';
      commentary = `${bowlerName} to ${strikerName}, FOUR!${challengeNote}`;
    } else if (baseRuns === 6) {
      displayCode = effectiveRuns > 6 ? `${effectiveRuns}` : '6';
      commentary = `${bowlerName} to ${strikerName}, MAXIMUM SIX!${challengeNote}`;
    } else {
      displayCode = `${effectiveRuns}`;
      commentary = `${bowlerName} to ${strikerName}, ${effectiveRuns} run${effectiveRuns > 1 ? 's' : ''}.${challengeNote}`;
    }

    if (baseRuns % 2 === 1 && inn.nonStriker) {
      const temp = inn.striker;
      inn.striker = inn.nonStriker;
      inn.nonStriker = temp;
    }
  }

  // Apply run delta safely (floor total innings runs at 0)
  inn.runs = Math.max(0, inn.runs + totalRunsDelta);

  if (isLegal) {
    inn.legalBalls += 1;
    bowlerStats.balls += 1;
  }

  const event: BallEvent = {
    id: `ball-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    overNumber: overNum,
    ballInOver: isLegal ? ballInOverBefore + 1 : ballInOverBefore,
    isLegal,
    runsOffBat,
    extraRuns,
    totalRunsDelta,
    extraType,
    isWicket,
    dismissalKind: input.dismissalKind,
    striker: strikerName,
    bowler: bowlerName,
    displayCode,
    commentary,
    challengeApplied: challenge?.shortLabel,
  };

  inn.currentOverEvents.push(event);
  inn.ballLog.unshift(event);

  // Check Target Chased (2nd innings)
  if (
    cloned.currentInningsIndex === 1 &&
    cloned.targetScore !== undefined &&
    inn.runs >= cloned.targetScore
  ) {
    inn.isComplete = true;
    inn.completionReason = 'Target chased';
    finalizeMatchResult(cloned);
    return cloned;
  }

  // Check All Out
  if (inn.wickets >= maxWickets) {
    inn.isComplete = true;
    inn.completionReason = 'All out';
    handleInningsCompletion(cloned);
    return cloned;
  }

  // Check Overs Complete
  if (inn.legalBalls >= maxLegalBalls) {
    inn.isComplete = true;
    inn.completionReason = `${oversPerInnings} overs completed`;
    handleInningsCompletion(cloned);
    return cloned;
  }

  // Check End of Over (legal delivery completed the 6th ball)
  if (isLegal && inn.legalBalls % 6 === 0) {
    if (bowlerStats.currentOverRuns === 0) {
      bowlerStats.maidens += 1;
    }
    bowlerStats.currentOverRuns = 0;
    inn.currentOverEvents = [];
    inn.activeChallenge = null;
    // Rotate strike at end of over if 2 batters are at the crease
    if (inn.nonStriker) {
      const temp = inn.striker;
      inn.striker = inn.nonStriker;
      inn.nonStriker = temp;
    }
    // Prompt bowler change if team has >1 player
    if (inn.bowlingLineup.length > 1) {
      inn.needsNewBowler = true;
    }
  }

  return cloned;
}

function handleInningsCompletion(match: MatchState) {
  if (match.currentInningsIndex === 0) {
    match.targetScore = match.innings[0].runs + 1;
    match.status = 'innings_break';
  } else {
    finalizeMatchResult(match);
  }
}

export function startSecondInnings(match: MatchState): MatchState {
  if (match.innings.length > 1) return match;
  const first = match.innings[0];
  const second = createInnings(
    2,
    first.bowlingTeam,
    first.battingTeam,
    first.bowlingLineup,
    first.battingLineup,
    null
  );
  return {
    ...match,
    status: 'in_progress',
    currentInningsIndex: 1,
    targetScore: first.runs + 1,
    innings: [first, second],
  };
}

export function endCurrentInningsEarly(match: MatchState): MatchState {
  const cloned: MatchState = JSON.parse(JSON.stringify(match));
  const inn = cloned.innings[cloned.currentInningsIndex];
  if (!inn) return match;
  inn.isComplete = true;
  inn.completionReason = 'Innings declared';
  handleInningsCompletion(cloned);
  return cloned;
}

function finalizeMatchResult(match: MatchState) {
  const inn1 = match.innings[0];
  const inn2 = match.innings[1];
  if (!inn2) return;

  match.status = 'completed';
  match.completedAt = new Date().toISOString();

  const maxWickets = match.config.rules.lastManStands
    ? match.config.playersPerSide
    : Math.max(1, match.config.playersPerSide - 1);

  if (inn2.runs > inn1.runs) {
    const wicketsRemaining = Math.max(1, maxWickets - inn2.wickets);
    match.winnerTeam = inn2.battingTeam;
    match.resultSummary = `${inn2.battingTeam} won by ${wicketsRemaining} wicket${wicketsRemaining > 1 ? 's' : ''}`;
  } else if (inn1.runs > inn2.runs) {
    const runMargin = inn1.runs - inn2.runs;
    match.winnerTeam = inn1.battingTeam;
    match.resultSummary = `${inn1.battingTeam} won by ${runMargin} run${runMargin > 1 ? 's' : ''}`;
  } else {
    match.winnerTeam = 'Tie';
    match.resultSummary = 'Match Tied — Super Over Ready!';
  }

  // Compute Man of the Match
  const playerImpact: Record<string, { score: number; summaryParts: string[] }> = {};
  for (const inn of [inn1, inn2]) {
    for (const b of Object.values(inn.batters)) {
      if (!playerImpact[b.playerName]) playerImpact[b.playerName] = { score: 0, summaryParts: [] };
      playerImpact[b.playerName].score += b.runs * 1.5 + b.sixes * 2;
      if (b.runs > 0 || b.balls > 0) {
        playerImpact[b.playerName].summaryParts.push(
          `${b.runs}${b.isOut ? '' : '*'} (${b.balls})`
        );
      }
    }
    for (const bw of Object.values(inn.bowlers)) {
      if (!playerImpact[bw.playerName]) playerImpact[bw.playerName] = { score: 0, summaryParts: [] };
      playerImpact[bw.playerName].score += bw.wickets * 22 - bw.runsConceded * 0.3;
      if (bw.balls > 0) {
        playerImpact[bw.playerName].summaryParts.push(
          `${bw.wickets}/${bw.runsConceded} (${formatOvers(bw.balls)})`
        );
      }
    }
  }

  let bestName = inn1.striker;
  let bestScore = -999;
  let bestSummary = 'All-round effort';
  for (const [name, data] of Object.entries(playerImpact)) {
    if (data.score > bestScore) {
      bestScore = data.score;
      bestName = name;
      bestSummary = data.summaryParts.join(' & ') || 'Match Impact';
    }
  }
  match.manOfTheMatch = {
    name: bestName,
    summary: bestSummary,
  };
}

export function mergeMatchIntoPlayers(
  players: PlayerProfile[],
  completedMatch: MatchState
): PlayerProfile[] {
  const map = new Map<string, PlayerProfile>();
  players.forEach((p) => map.set(p.name.toLowerCase(), { ...p }));

  const participants = new Set<string>();

  for (const inn of completedMatch.innings) {
    if (!inn) continue;
    for (const b of Object.values(inn.batters)) {
      participants.add(b.playerName);
      const key = b.playerName.toLowerCase();
      const existing = map.get(key) || createBlankProfile(b.playerName, inn.battingTeam);
      existing.runs += b.runs;
      existing.ballsFaced += b.balls;
      existing.fours += b.fours;
      existing.sixes += b.sixes;
      if (b.runs > existing.highScore) existing.highScore = b.runs;
      existing.auraPoints += b.runs * 2 + b.sixes * 6 + b.fours * 3;
      existing.auraTier = computeTier(existing.auraPoints);
      map.set(key, existing);
    }

    for (const bw of Object.values(inn.bowlers)) {
      participants.add(bw.playerName);
      const key = bw.playerName.toLowerCase();
      const existing = map.get(key) || createBlankProfile(bw.playerName, inn.bowlingTeam);
      existing.wickets += bw.wickets;
      existing.ballsBowled += bw.balls;
      existing.runsConceded += bw.runsConceded;
      existing.auraPoints += bw.wickets * 25;
      if (existing.wickets > existing.runs / 15 && existing.role === 'Batter') {
        existing.role = 'All-Rounder';
      }
      existing.auraTier = computeTier(existing.auraPoints);
      map.set(key, existing);
    }
  }

  for (const name of participants) {
    const p = map.get(name.toLowerCase());
    if (p) p.matches += 1;
  }

  return Array.from(map.values()).sort((a, b) => b.auraPoints - a.auraPoints);
}

export function registerLineupPlayers(
  players: PlayerProfile[],
  config: MatchConfig
): PlayerProfile[] {
  const map = new Map<string, PlayerProfile>();
  players.forEach((p) => map.set(p.name.trim().toLowerCase(), { ...p }));

  const addSquad = (names: string[], teamName: string) => {
    for (const raw of names) {
      const clean = raw.trim();
      if (!clean || /^Team [AB] #\d+$/i.test(clean) || /^Player [AB]?\d+$/i.test(clean)) {
        continue;
      }
      const key = clean.toLowerCase();
      if (!map.has(key)) {
        map.set(key, createBlankProfile(clean, teamName));
      } else {
        const existing = map.get(key)!;
        if (!existing.teamTag || existing.teamTag === 'Team A' || existing.teamTag === 'Team B') {
          existing.teamTag = teamName;
        }
      }
    }
  };

  addSquad(config.teamAPlayers, config.teamAName);
  addSquad(config.teamBPlayers, config.teamBName);

  return Array.from(map.values()).sort((a, b) => b.auraPoints - a.auraPoints);
}

function createBlankProfile(name: string, teamTag: string): PlayerProfile {
  return {
    id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    role: 'All-Rounder',
    auraTitle: 'Street Contender',
    auraTier: 'Rising',
    teamTag,
    matches: 0,
    runs: 0,
    ballsFaced: 0,
    fours: 0,
    sixes: 0,
    highScore: 0,
    wickets: 0,
    ballsBowled: 0,
    runsConceded: 0,
    auraPoints: 120,
  };
}

function computeTier(points: number): PlayerProfile['auraTier'] {
  if (points >= 900) return 'Gully Legend';
  if (points >= 750) return 'Street Ace';
  if (points >= 500) return 'Pitch Spark';
  return 'Rising';
}
