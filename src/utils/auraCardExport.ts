import { PlayerProfile } from '../types/cricket';
import { calcEconomy, calcStrikeRate, formatOvers } from './scoringEngine';

export type ShareCardFormat = 'story' | 'post';
export type ShareCardTheme = 'dusk' | 'classic';

export interface AuraShareOptions {
  player: PlayerProfile;
  rank: number;
  totalPlayers: number;
  format: ShareCardFormat;
  theme: ShareCardTheme;
  appUrl: string;
}

interface Palette {
  bgTop: string;
  bgBottom: string;
  glowA: string;
  glowB: string;
  surface: string;
  surfaceBorder: string;
  primary: string;
  onPrimary: string;
  secondary: string;
  textMain: string;
  textMuted: string;
  hairline: string;
  promoBg: string;
  promoBorder: string;
}

const PALETTES: Record<ShareCardTheme, Palette> = {
  dusk: {
    bgTop: '#1B110E',
    bgBottom: '#281813',
    glowA: 'rgba(154, 52, 18, 0.34)',
    glowB: 'rgba(41, 161, 149, 0.22)',
    surface: '#261A16',
    surfaceBorder: 'rgba(222, 192, 183, 0.18)',
    primary: '#FFB59F',
    onPrimary: '#3D1002',
    secondary: '#6BD8CB',
    textMain: '#FFF4F0',
    textMuted: '#D6B8AE',
    hairline: 'rgba(222, 192, 183, 0.16)',
    promoBg: '#160C09',
    promoBorder: 'rgba(255, 181, 159, 0.25)',
  },
  classic: {
    bgTop: '#FFF8F6',
    bgBottom: '#F7E5DF',
    glowA: 'rgba(120, 31, 0, 0.11)',
    glowB: 'rgba(0, 106, 97, 0.10)',
    surface: '#FFFFFF',
    surfaceBorder: 'rgba(139, 113, 106, 0.24)',
    primary: '#781F00',
    onPrimary: '#FFFFFF',
    secondary: '#006A61',
    textMain: '#241916',
    textMuted: '#634C45',
    hairline: 'rgba(139, 113, 106, 0.2)',
    promoBg: '#241916',
    promoBorder: 'rgba(120, 31, 0, 0.25)',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  initialSize: number,
  minSize: number,
  fontTemplate: (size: number) => string
): { fontSize: number; display: string } {
  let size = initialSize;
  while (size > minSize) {
    ctx.font = fontTemplate(size);
    if (ctx.measureText(text).width <= maxWidth) {
      return { fontSize: size, display: text };
    }
    size -= 2;
  }
  ctx.font = fontTemplate(minSize);
  let trimmed = text;
  while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return { fontSize: minSize, display: trimmed === text ? text : `${trimmed}…` };
}

function formatCleanUrl(url: string): string {
  return url.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

export function buildPromoCaption(
  player: PlayerProfile,
  rank: number,
  totalPlayers: number,
  appUrl: string
): string {
  const sr = calcStrikeRate(player.runs, player.ballsFaced);
  const econ = calcEconomy(player.runsConceded, player.ballsBowled);
  const rankLine =
    rank === 1 && totalPlayers > 1
      ? `Ranked #1 Aura Leader on Crease!`
      : totalPlayers > 1
        ? `Ranked #${rank} of ${totalPlayers} on Crease!`
        : `Official Aura Card on Crease!`;

  const statBits: string[] = [];
  if (player.runs > 0 || player.wickets === 0) {
    statBits.push(`${player.runs} runs (SR ${sr})`);
  }
  if (player.wickets > 0) {
    statBits.push(`${player.wickets} wkts (Econ ${econ})`);
  }
  if (player.highScore > 0) {
    statBits.push(`HS ${player.highScore}`);
  }

  return [
    `${player.name} — ${player.auraPoints} Aura XP (${player.auraTier})`,
    `${rankLine} Signature Aura: "${player.auraTitle}"`,
    statBits.length > 0 ? `Career: ${statBits.join(' · ')}` : `Role: ${player.role} · ${player.teamTag}`,
    `Can you beat my Aura XP? Score your next gully or club match live on Crease:`,
    appUrl,
    `#CreaseCricket #AuraCard #GullyCricket`,
  ].join('\n');
}

export async function renderAuraCardToBlob(options: AuraShareOptions): Promise<{
  blob: Blob;
  dataUrl: string;
  fileName: string;
}> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if font loading fails
    }
  }

  const { player, rank, totalPlayers, format, theme, appUrl } = options;
  const isStory = format === 'story';
  const width = 1080;
  const height = isStory ? 1920 : 1350;
  const p = PALETTES[theme];

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  // 1. Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, p.bgTop);
  bgGrad.addColorStop(1, p.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Soft cricket-field atmospheric radial accents
  const glowA = ctx.createRadialGradient(width * 0.84, height * 0.14, 20, width * 0.84, height * 0.14, 520);
  glowA.addColorStop(0, p.glowA);
  glowA.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, width, height);

  const glowB = ctx.createRadialGradient(width * 0.16, height * 0.78, 20, width * 0.16, height * 0.78, 480);
  glowB.addColorStop(0, p.glowB);
  glowB.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, width, height);

  // 3. Subtle geometric cricket pitch crease & boundary arcs
  ctx.save();
  ctx.strokeStyle = p.hairline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(width * 0.5, height * 0.5, width * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle horizontal crease ticks near top and bottom of main card area
  const marginX = 72;
  const cardW = width - marginX * 2;
  ctx.restore();

  // 4. Outer editorial frame
  const topBrandY = isStory ? 116 : 74;

  // Brand lockup at top-left
  drawRoundedRect(ctx, marginX, topBrandY, 58, 58, 12);
  ctx.fillStyle = p.primary;
  ctx.fill();

  // Minimal cricket bat & ball monogram inside icon
  ctx.save();
  ctx.strokeStyle = p.onPrimary;
  ctx.fillStyle = p.onPrimary;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(marginX + 19, topBrandY + 41);
  ctx.lineTo(marginX + 39, topBrandY + 17);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(marginX + 41, topBrandY + 39, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = p.textMain;
  ctx.font = '700 34px "Hubot Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Crease', marginX + 74, topBrandY + 22);

  ctx.fillStyle = p.textMuted;
  ctx.font = '500 20px "Commissioner", sans-serif';
  ctx.fillText('Gully to Pro Cricket Scorer', marginX + 74, topBrandY + 49);

  // Top-right rank callout (unboxed typographic right-aligned)
  ctx.textAlign = 'right';
  const rankLabel =
    rank === 1 && totalPlayers > 1
      ? 'TOP AURA LEADER'
      : totalPlayers > 1
        ? `SQUAD RANK #${rank} OF ${totalPlayers}`
        : 'OFFICIAL AURA CARD';
  ctx.fillStyle = p.secondary;
  ctx.font = '700 22px "Source Code Pro", monospace';
  ctx.fillText(rankLabel, width - marginX, topBrandY + 22);

  ctx.fillStyle = p.textMuted;
  ctx.font = '500 20px "Commissioner", sans-serif';
  ctx.fillText(player.teamTag, width - marginX, topBrandY + 49);
  ctx.textAlign = 'left';

  // Hairline divider under brand header
  const headerRuleY = topBrandY + 86;
  ctx.fillStyle = p.hairline;
  ctx.fillRect(marginX, headerRuleY, cardW, 2);

  // 5. Main Player Card Container
  const mainCardY = headerRuleY + (isStory ? 56 : 36);
  const promoBoxH = isStory ? 236 : 184;
  const bottomMargin = isStory ? 104 : 68;
  const mainCardH = height - mainCardY - promoBoxH - bottomMargin - (isStory ? 44 : 28);

  drawRoundedRect(ctx, marginX, mainCardY, cardW, mainCardH, 24);
  ctx.fillStyle = p.surface;
  ctx.fill();
  ctx.strokeStyle = p.surfaceBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  const innerX = marginX + 56;
  const innerW = cardW - 112;
  let cursorY = mainCardY + (isStory ? 74 : 54);

  // Kicker: Tier · Role
  ctx.fillStyle = p.secondary;
  ctx.font = '700 26px "Commissioner", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(`${player.auraTier}  ·  ${player.role}`, innerX, cursorY);
  cursorY += isStory ? 54 : 44;

  // Player Name (auto-fit)
  const fittedName = fitText(
    ctx,
    player.name,
    innerW,
    isStory ? 84 : 72,
    44,
    (sz) => `800 ${sz}px "Hubot Sans", sans-serif`
  );
  ctx.fillStyle = p.textMain;
  ctx.font = `800 ${fittedName.fontSize}px "Hubot Sans", sans-serif`;
  ctx.fillText(fittedName.display, innerX, cursorY);
  cursorY += fittedName.fontSize + (isStory ? 22 : 16);

  // Signature Aura Title
  const fittedTitle = fitText(
    ctx,
    `“${player.auraTitle}”`,
    innerW,
    isStory ? 34 : 30,
    22,
    (sz) => `500 ${sz}px "Commissioner", sans-serif`
  );
  ctx.fillStyle = p.textMuted;
  ctx.font = `500 ${fittedTitle.fontSize}px "Commissioner", sans-serif`;
  ctx.fillText(fittedTitle.display, innerX, cursorY);
  cursorY += fittedTitle.fontSize + (isStory ? 64 : 42);

  // 6. Hero Aura XP Showcase Panel
  const xpBoxH = isStory ? 270 : 210;
  drawRoundedRect(ctx, innerX, cursorY, innerW, xpBoxH, 18);
  ctx.fillStyle = theme === 'dusk' ? 'rgba(255, 181, 159, 0.09)' : 'rgba(120, 31, 0, 0.06)';
  ctx.fill();
  ctx.strokeStyle = theme === 'dusk' ? 'rgba(255, 181, 159, 0.24)' : 'rgba(120, 31, 0, 0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = p.textMuted;
  ctx.font = '600 22px "Commissioner", sans-serif';
  ctx.fillText('TOTAL AURA POINTS', innerX + 36, cursorY + (isStory ? 34 : 26));

  // Big Aura XP Numeral
  ctx.fillStyle = p.primary;
  ctx.font = `700 ${isStory ? 124 : 98}px "Source Code Pro", monospace`;
  ctx.fillText(String(player.auraPoints), innerX + 34, cursorY + (isStory ? 78 : 60));

  // Right side of XP box: Rank & Matches summary
  ctx.textAlign = 'right';
  ctx.fillStyle = p.secondary;
  ctx.font = `700 ${isStory ? 44 : 36}px "Source Code Pro", monospace`;
  ctx.fillText(`#${rank}`, innerX + innerW - 36, cursorY + (isStory ? 74 : 56));

  ctx.fillStyle = p.textMuted;
  ctx.font = '600 22px "Commissioner", sans-serif';
  ctx.fillText(
    rank === 1 && totalPlayers > 1 ? 'Squad Leader' : 'Squad Rank',
    innerX + innerW - 36,
    cursorY + (isStory ? 132 : 104)
  );

  ctx.fillStyle = p.textMain;
  ctx.font = '600 24px "Source Code Pro", monospace';
  ctx.fillText(
    `${player.matches} ${player.matches === 1 ? 'Match' : 'Matches'}`,
    innerX + innerW - 36,
    cursorY + (isStory ? 186 : 146)
  );
  ctx.textAlign = 'left';

  cursorY += xpBoxH + (isStory ? 60 : 42);

  // 7. Career Stat Matrix (2x2 clean grid separated by hairlines)
  const sr = calcStrikeRate(player.runs, player.ballsFaced);
  const econ = calcEconomy(player.runsConceded, player.ballsBowled);

  const stats: { label: string; value: string; sub: string; accent?: boolean }[] = [
    {
      label: 'CAREER RUNS',
      value: String(player.runs),
      sub: `HS ${player.highScore} · ${player.fours}×4 · ${player.sixes}×6`,
    },
    {
      label: 'STRIKE RATE',
      value: sr,
      sub: `${player.ballsFaced} balls faced`,
    },
    {
      label: 'WICKETS',
      value: String(player.wickets),
      sub: `${formatOvers(player.ballsBowled)} overs bowled`,
      accent: true,
    },
    {
      label: 'ECONOMY',
      value: econ,
      sub: `${player.runsConceded} runs conceded`,
    },
  ];

  const colGap = 36;
  const colW = (innerW - colGap) / 2;
  const rowH = isStory ? 176 : 138;

  // Horizontal divider above stats
  ctx.fillStyle = p.hairline;
  ctx.fillRect(innerX, cursorY, innerW, 2);

  stats.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = innerX + col * (colW + colGap);
    const sy = cursorY + 26 + row * rowH;

    if (row === 1 && col === 0) {
      ctx.fillStyle = p.hairline;
      ctx.fillRect(innerX, sy - 20, innerW, 2);
    }

    ctx.fillStyle = p.textMuted;
    ctx.font = '600 20px "Commissioner", sans-serif';
    ctx.fillText(item.label, sx, sy);

    ctx.fillStyle = item.accent ? p.secondary : p.textMain;
    ctx.font = `700 ${isStory ? 62 : 50}px "Source Code Pro", monospace`;
    ctx.fillText(item.value, sx, sy + 32);

    ctx.fillStyle = p.textMuted;
    ctx.font = '500 21px "Commissioner", sans-serif';
    ctx.fillText(item.sub, sx, sy + (isStory ? 108 : 90));
  });

  // 8. Promotional App Banner Footer
  const promoY = mainCardY + mainCardH + (isStory ? 44 : 28);
  drawRoundedRect(ctx, marginX, promoY, cardW, promoBoxH, 20);
  ctx.fillStyle = p.promoBg;
  ctx.fill();
  ctx.strokeStyle = p.promoBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  const promoPadX = marginX + 44;
  ctx.fillStyle = '#FFB59F';
  ctx.font = '700 24px "Hubot Sans", sans-serif';
  ctx.fillText('SCORED LIVE ON CREASE', promoPadX, promoY + (isStory ? 38 : 28));

  ctx.fillStyle = '#FFF4F0';
  ctx.font = `700 ${isStory ? 38 : 32}px "Hubot Sans", sans-serif`;
  ctx.fillText('Can you beat my Aura XP?', promoPadX, promoY + (isStory ? 84 : 66));

  const cleanDomain = formatCleanUrl(appUrl);
  const fittedUrl = fitText(
    ctx,
    cleanDomain,
    cardW - 88,
    isStory ? 24 : 22,
    16,
    (sz) => `600 ${sz}px "Source Code Pro", monospace`
  );
  ctx.fillStyle = '#6BD8CB';
  ctx.font = `600 ${fittedUrl.fontSize}px "Source Code Pro", monospace`;
  ctx.fillText(fittedUrl.display, promoPadX, promoY + (isStory ? 156 : 122));

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('Could not export Aura Card image.'));
    }, 'image/png');
  });

  const dataUrl = canvas.toDataURL('image/png');
  const safeName = player.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'player';
  const fileName = `crease-aura-${safeName}-${format}.png`;

  return { blob, dataUrl, fileName };
}
