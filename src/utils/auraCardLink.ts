import { PlayerProfile } from '../types/cricket';

export interface ParsedCardUrl {
  cardId: string;
  sharedSnapshot: {
    player: PlayerProfile;
    rank?: number;
    totalPlayers?: number;
  } | null;
}

interface CompactCardSnapshot {
  n: string;
  r: PlayerProfile['role'];
  t: string;
  ti: PlayerProfile['auraTier'];
  tm: string;
  m: number;
  ru: number;
  bf: number;
  f4: number;
  s6: number;
  hs: number;
  wk: number;
  bb: number;
  rc: number;
  xp: number;
  rk?: number;
  tot?: number;
}

const VALID_ROLES = new Set<PlayerProfile['role']>(['Batter', 'Bowler', 'All-Rounder', 'Keeper']);
const VALID_TIERS = new Set<PlayerProfile['auraTier']>([
  'Gully Legend',
  'Street Ace',
  'Pitch Spark',
  'Rising',
]);

function encodeBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function toSafeNumber(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

export function buildAuraCardShareUrl(
  player: PlayerProfile,
  rank?: number,
  totalPlayers?: number
): string {
  const baseOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://crease.app';

  const snapshot: CompactCardSnapshot = {
    n: player.name.slice(0, 60),
    r: player.role,
    t: player.auraTitle.slice(0, 60),
    ti: player.auraTier,
    tm: player.teamTag.slice(0, 40),
    m: player.matches,
    ru: player.runs,
    bf: player.ballsFaced,
    f4: player.fours,
    s6: player.sixes,
    hs: player.highScore,
    wk: player.wickets,
    bb: player.ballsBowled,
    rc: player.runsConceded,
    xp: player.auraPoints,
    rk: rank,
    tot: totalPlayers,
  };

  try {
    const params = new URLSearchParams();
    params.set('card', player.id);
    params.set('d', encodeBase64Url(JSON.stringify(snapshot)));
    return `${baseOrigin}/?${params.toString()}`;
  } catch {
    return `${baseOrigin}/?card=${encodeURIComponent(player.id)}`;
  }
}

export function parseAuraCardFromUrl(): ParsedCardUrl | null {
  if (typeof window === 'undefined') return null;

  const params = new URLSearchParams(window.location.search);
  const rawId =
    params.get('card') ?? params.get('cardId') ?? params.get('auraCard') ?? '';
  const cardId = rawId.trim();
  if (!cardId) return null;

  let sharedSnapshot: ParsedCardUrl['sharedSnapshot'] = null;
  const encodedData = params.get('d');
  if (encodedData) {
    try {
      const parsed = JSON.parse(decodeBase64Url(encodedData)) as Partial<CompactCardSnapshot>;
      if (typeof parsed.n === 'string' && parsed.n.trim()) {
        const role: PlayerProfile['role'] =
          parsed.r && VALID_ROLES.has(parsed.r) ? parsed.r : 'All-Rounder';
        const auraTier: PlayerProfile['auraTier'] =
          parsed.ti && VALID_TIERS.has(parsed.ti) ? parsed.ti : 'Pitch Spark';

        sharedSnapshot = {
          player: {
            id: cardId,
            name: parsed.n.trim().slice(0, 60),
            role,
            auraTitle:
              typeof parsed.t === 'string' && parsed.t.trim()
                ? parsed.t.trim().slice(0, 60)
                : 'Pitch Spark',
            auraTier,
            teamTag:
              typeof parsed.tm === 'string' && parsed.tm.trim()
                ? parsed.tm.trim().slice(0, 40)
                : 'Gully XI',
            matches: toSafeNumber(parsed.m),
            runs: toSafeNumber(parsed.ru),
            ballsFaced: toSafeNumber(parsed.bf),
            fours: toSafeNumber(parsed.f4),
            sixes: toSafeNumber(parsed.s6),
            highScore: toSafeNumber(parsed.hs),
            wickets: toSafeNumber(parsed.wk),
            ballsBowled: toSafeNumber(parsed.bb),
            runsConceded: toSafeNumber(parsed.rc),
            auraPoints: toSafeNumber(parsed.xp, 500),
          },
          rank: parsed.rk ? toSafeNumber(parsed.rk, 1) : undefined,
          totalPlayers: parsed.tot ? toSafeNumber(parsed.tot, 1) : undefined,
        };
      }
    } catch {
      sharedSnapshot = null;
    }
  }

  return { cardId, sharedSnapshot };
}

export function clearAuraCardFromUrl(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('card');
    url.searchParams.delete('cardId');
    url.searchParams.delete('auraCard');
    url.searchParams.delete('d');
    const nextSearch = url.searchParams.toString();
    const nextUrl = `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}${url.hash}`;
    window.history.replaceState({}, '', nextUrl);
  } catch {
    // Ignore history API errors in restricted environments
  }
}
