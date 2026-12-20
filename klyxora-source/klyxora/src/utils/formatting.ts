export type ThemeTier = 'free' | 'premium' | 'deluxe';

export interface FormatToken {
  type: 'text' | 'bold' | 'italic' | 'code' | 'spoiler' | 'rainbow' | 'link' | 'mention';
  value: string;
  href?: string;
}

export interface SlashCommandResult {
  handled: boolean;
  type?: 'roll' | 'flip' | 'shrug' | 'me' | 'ttt' | 'rps' | 'clear' | 'theme' | 'help' | 'invalid';
  text?: string;
  game?: 'ttt' | 'rps';
  themeId?: string;
}

const PROFANITY_LIST = ['fuck', 'shit', 'bitch', 'asshole', 'bastard', 'cunt', 'dick'];

export function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!isSafeHttpUrl(trimmed)) return null;
  try {
    return new URL(trimmed).toString();
  } catch {
    return null;
  }
}

export function filterProfanity(text: string): string {
  if (!text) return '';
  let out = text;
  for (const word of PROFANITY_LIST) {
    const re = new RegExp(`\\b${word}\\b`, 'gi');
    out = out.replace(re, (m) => m[0] + '*'.repeat(Math.max(1, m.length - 1)));
  }
  return out;
}

export function canAccessTheme(
  tier: ThemeTier,
  flags: { isPremium: boolean; isDeluxe: boolean; isAdmin?: boolean }
): boolean {
  if (flags.isAdmin) return true;
  if (tier === 'free') return true;
  if (tier === 'premium') return flags.isPremium || flags.isDeluxe;
  return flags.isDeluxe;
}

export function formatCoins(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  if (Number.isInteger(safe)) {
    return safe.toLocaleString('en-US');
  }
  return safe.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function computeStreak(datesIso: string[], todayIso: string): number {
  const uniqueDays = new Set<string>();
  for (const iso of datesIso) {
    if (!iso) continue;
    uniqueDays.add(iso.slice(0, 10));
  }
  const today = new Date(`${todayIso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(today.getTime())) return 0;
  let streak = 0;
  for (let i = 0; i < 3650; i++) {
    const d = new Date(today.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    if (uniqueDays.has(key)) {
      streak++;
    } else if (i === 0) {
      // Allow streak to continue if user hasn't posted today yet
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function parseMessageTokens(raw: string): FormatToken[] {
  const tokens: FormatToken[] = [];
  const pattern =
    /(\|\|[^|]+\|\||`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|https?:\/\/[^\s<>]+|@[a-zA-Z0-9_]{2,24})/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: raw.slice(lastIndex, match.index) });
    }
    const seg = match[0];
    if (seg.startsWith('||') && seg.endsWith('||') && seg.length > 4) {
      tokens.push({ type: 'spoiler', value: seg.slice(2, -2) });
    } else if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
      tokens.push({ type: 'code', value: seg.slice(1, -1) });
    } else if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
      tokens.push({ type: 'bold', value: seg.slice(2, -2) });
    } else if (seg.startsWith('*') && seg.endsWith('*') && seg.length > 2) {
      tokens.push({ type: 'italic', value: seg.slice(1, -1) });
    } else if (seg.startsWith('@')) {
      tokens.push({ type: 'mention', value: seg });
    } else {
      const safe = sanitizeExternalUrl(seg);
      if (safe) {
        tokens.push({ type: 'link', value: seg, href: safe });
      } else {
        tokens.push({ type: 'text', value: seg });
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < raw.length) {
    tokens.push({ type: 'text', value: raw.slice(lastIndex) });
  }
  return tokens;
}

export function extractYouTubeId(url: string): string | null {
  const safe = sanitizeExternalUrl(url);
  if (!safe) return null;
  try {
    const u = new URL(safe);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = u.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = u.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      const idx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
      if (idx >= 0 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) {
        return parts[idx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function parseSlashCommand(input: string, randomValue = Math.random()): SlashCommandResult {
  const trimmed = input.trim();
  if (!trimmed.startsWith('/')) return { handled: false };
  const [cmdRaw, ...rest] = trimmed.split(/\s+/);
  const cmd = cmdRaw.toLowerCase();
  const arg = rest.join(' ').trim();

  switch (cmd) {
    case '/roll': {
      const max = Math.min(1000, Math.max(2, Number.parseInt(arg, 10) || 100));
      const rolled = Math.floor(randomValue * max) + 1;
      return { handled: true, type: 'roll', text: `Rolled a ${rolled} (1-${max})` };
    }
    case '/flip': {
      const side = randomValue < 0.5 ? 'Heads' : 'Tails';
      return { handled: true, type: 'flip', text: `Coin flip: ${side}` };
    }
    case '/shrug': {
      const suffix = arg ? `${arg} ` : '';
      return { handled: true, type: 'shrug', text: `${suffix}¯\\_(ツ)_/¯` };
    }
    case '/me': {
      if (!arg) return { handled: true, type: 'invalid', text: 'Usage: /me <action>' };
      return { handled: true, type: 'me', text: `* ${arg} *` };
    }
    case '/ttt':
      return { handled: true, type: 'ttt', game: 'ttt', text: 'Started a game of Tic-Tac-Toe!' };
    case '/rps':
      return { handled: true, type: 'rps', game: 'rps', text: 'Started a round of Rock Paper Scissors!' };
    case '/theme':
      if (!arg) return { handled: true, type: 'invalid', text: 'Usage: /theme <theme-id>' };
      return { handled: true, type: 'theme', themeId: arg.toLowerCase() };
    case '/clear':
      return { handled: true, type: 'clear' };
    case '/help':
      return {
        handled: true,
        type: 'help',
        text: 'Commands: /roll [max], /flip, /shrug [text], /me <action>, /ttt, /rps, /theme <id>, /clear',
      };
    default:
      return { handled: false };
  }
}
