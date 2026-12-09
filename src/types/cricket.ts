export type AppTab = 'home' | 'live' | 'setup' | 'aura';

export interface UserSession {
  mode: 'authenticated' | 'guest';
  displayName: string;
  email?: string;
  signedInAt: string;
}

export interface GullyRules {
  oneTipOneHand: boolean;
  lastManStands: boolean;
  wallBounceFour: boolean;
  directRoofOut: boolean;
  noBallFreeHit: boolean;
  wideRebowl: boolean;
}

export interface OverChallenge {
  id: string;
  title: string;
  shortLabel: string;
  description: string;
  effectType:
    | 'double_boundaries'
    | 'sixer_bonus'
    | 'dot_penalty'
    | 'free_hit_over'
    | 'one_hand_catch'
    | 'golden_arm'
    | 'switch_hit'
    | 'mystery_joker';
  colorHex: string;
  textColorHex: string;
  enabled: boolean;
}

export interface PlayerProfile {
  id: string;
  name: string;
  role: 'Batter' | 'Bowler' | 'All-Rounder' | 'Keeper';
  auraTitle: string;
  auraTier: 'Gully Legend' | 'Street Ace' | 'Pitch Spark' | 'Rising';
  teamTag: string;
  matches: number;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  highScore: number;
  wickets: number;
  ballsBowled: number;
  runsConceded: number;
  auraPoints: number;
}

export interface BatterInningsStats {
  playerName: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalText?: string;
}

export interface BowlerInningsStats {
  playerName: string;
  balls: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  currentOverRuns: number;
}

export type DismissalKind =
  | 'Bowled'
  | 'Caught'
  | 'Run Out'
  | 'Stumped'
  | 'LBW'
  | 'Hit Wicket'
  | 'One-Tip One-Hand'
  | 'Direct Wall Out';

export interface BallEvent {
  id: string;
  overNumber: number; // 1-indexed
  ballInOver: number; // 1-indexed legal delivery count within over (or current count for extra)
  isLegal: boolean;
  runsOffBat: number;
  extraRuns: number;
  totalRunsDelta: number;
  extraType?: 'wide' | 'no_ball' | 'bye';
  isWicket: boolean;
  dismissalKind?: DismissalKind;
  dismissedBatter?: string;
  striker: string;
  bowler: string;
  displayCode: string; // e.g., "•", "1", "4", "6", "W", "WD", "NB", "B1"
  commentary: string;
  challengeApplied?: string;
}

export interface InningsState {
  inningsNumber: 1 | 2;
  battingTeam: string;
  bowlingTeam: string;
  battingLineup: string[];
  bowlingLineup: string[];
  runs: number;
  wickets: number;
  legalBalls: number;
  extras: {
    wides: number;
    noBalls: number;
    byes: number;
  };
  striker: string;
  nonStriker: string | null;
  currentBowler: string;
  nextBatterIndex: number;
  batters: Record<string, BatterInningsStats>;
  bowlers: Record<string, BowlerInningsStats>;
  currentOverEvents: BallEvent[];
  ballLog: BallEvent[];
  activeChallenge: OverChallenge | null;
  isFreeHitNext: boolean;
  needsNewBowler: boolean;
  isComplete: boolean;
  completionReason?: string;
}

export interface MatchConfig {
  teamAName: string;
  teamBName: string;
  playersPerSide: number;
  oversPerInnings: number;
  tossWinner: 'A' | 'B';
  tossDecision: 'bat' | 'bowl';
  teamAPlayers: string[];
  teamBPlayers: string[];
  teamACaptain?: string;
  teamBCaptain?: string;
  rules: GullyRules;
}

export interface MatchState {
  id: string;
  createdAt: string;
  completedAt?: string;
  config: MatchConfig;
  status: 'in_progress' | 'innings_break' | 'completed';
  currentInningsIndex: 0 | 1;
  innings: [InningsState] | [InningsState, InningsState];
  targetScore?: number;
  resultSummary?: string;
  winnerTeam?: string;
  manOfTheMatch?: {
    name: string;
    summary: string;
  };
}
