import { GullyRules, MatchConfig, MatchState, PlayerProfile } from '../types/cricket';

export const STITCH_HERO_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrC-n9tawU78RTaI2HxltOmBHx2IzCAwACfwoigt_z4Pe5dbRj6yOwGS-WMXDftZLaKdLKXPqBqSpNgp5j11rkUuZlqDl4saguCHJn8LxnzRJlvjvtvzkOfxouCZYTYMEx8Un8fc-YA64q8jjpYsrZJoCX3ROJrtc1gV3Onsw7bPN0ge811nGRWIhRiZ8onR3Vzrw0ZVD1ht2nbwREyGrynDvtg5-tidu0J-Qk6l04NvqdK0aBp4kIhM7h0XGw';

export const DEFAULT_GULLY_RULES: GullyRules = {
  oneTipOneHand: true,
  lastManStands: true,
  wallBounceFour: true,
  directRoofOut: false,
  noBallFreeHit: true,
  wideRebowl: true,
};

// Used to clean out previously pre-seeded demo profiles/matches from existing browser localStorage
export const LEGACY_SEEDED_PLAYER_IDS = new Set([
  'p-aarav',
  'p-zaid',
  'p-kabir',
  'p-yash',
  'p-rohan',
  'p-farhan',
]);

export const LEGACY_SEEDED_PLAYER_NAMES = new Set([
  'aarav sharma',
  'rohan verma',
  'kabir gill',
  'vikram nair',
  'dev patel',
  'siddharth rao',
  'arjun mehta',
  'neeraj yadav',
  'karan malhotra',
  'pranav joshi',
  'ishaan verma',
  'zaid khan',
  'yash chauhan',
  'manish tiwari',
  'aditya kapoor',
  'farhan sheikh',
  'nikhil saxena',
  'surya reddy',
  'omkar kulkarni',
  'tushar bhatia',
  'varun sinha',
  'harshvardhan',
]);

export const LEGACY_SEEDED_MATCH_IDS = new Set(['hist-1']);

export interface MatchPreset {
  id: string;
  title: string;
  subtitle: string;
  playersPerSide: number;
  oversPerInnings: number;
  rules: GullyRules;
}

export const MATCH_PRESETS: MatchPreset[] = [
  {
    id: 'street-blitz',
    title: 'Street Blitz',
    subtitle: '5 players · 5 overs · One-Tip One-Hand',
    playersPerSide: 5,
    oversPerInnings: 5,
    rules: {
      ...DEFAULT_GULLY_RULES,
      oneTipOneHand: true,
      lastManStands: true,
      wallBounceFour: true,
    },
  },
  {
    id: 'box-turf',
    title: 'Box Turf Clash',
    subtitle: '6 players · 6 overs · Wall Bounce 4s',
    playersPerSide: 6,
    oversPerInnings: 6,
    rules: {
      ...DEFAULT_GULLY_RULES,
      oneTipOneHand: false,
      lastManStands: false,
      wallBounceFour: true,
      directRoofOut: true,
    },
  },
  {
    id: 'weekend-t10',
    title: 'Club T10 Pro',
    subtitle: '11 players · 10 overs · Standard Free Hit',
    playersPerSide: 11,
    oversPerInnings: 10,
    rules: {
      oneTipOneHand: false,
      lastManStands: false,
      wallBounceFour: false,
      directRoofOut: false,
      noBallFreeHit: true,
      wideRebowl: true,
    },
  },
  {
    id: 'single-wicket',
    title: '1-on-1 Super Over',
    subtitle: '1 player · 2 overs · Last Man Stands',
    playersPerSide: 1,
    oversPerInnings: 2,
    rules: {
      ...DEFAULT_GULLY_RULES,
      oneTipOneHand: true,
      lastManStands: true,
    },
  },
];

export const INITIAL_PLAYERS: PlayerProfile[] = [];

export const INITIAL_MATCH_HISTORY: MatchState[] = [];

export const DEFAULT_MATCH_CONFIG: MatchConfig = {
  teamAName: 'Team A',
  teamBName: 'Team B',
  playersPerSide: 6,
  oversPerInnings: 6,
  tossWinner: 'A',
  tossDecision: 'bat',
  teamAPlayers: Array.from({ length: 6 }, () => ''),
  teamBPlayers: Array.from({ length: 6 }, () => ''),
  rules: DEFAULT_GULLY_RULES,
};
