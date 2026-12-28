import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canAccessTheme,
  computeStreak,
  escapeHtml,
  extractYouTubeId,
  filterProfanity,
  formatCoins,
  isSafeHttpUrl,
  parseMessageTokens,
  parseSlashCommand,
  sanitizeExternalUrl,
} from './formatting.ts';

test('escapeHtml neutralizes HTML injection characters', () => {
  assert.equal(
    escapeHtml('<script>alert("x&\'y")</script>'),
    '&lt;script&gt;alert(&quot;x&amp;&#39;y&quot;)&lt;/script&gt;'
  );
});

test('isSafeHttpUrl and sanitizeExternalUrl allow only http/https', () => {
  assert.equal(isSafeHttpUrl('https://klyxora.space'), true);
  assert.equal(isSafeHttpUrl('http://localhost:3000'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(sanitizeExternalUrl('javascript:void(0)'), null);
  assert.equal(sanitizeExternalUrl('https://example.com/a'), 'https://example.com/a');
});

test('filterProfanity masks listed words while preserving clean text', () => {
  assert.equal(filterProfanity('Hello world'), 'Hello world');
  assert.equal(filterProfanity('What the fuck'), 'What the f***');
});

test('canAccessTheme enforces tier access', () => {
  assert.equal(canAccessTheme('free', { isPremium: false, isDeluxe: false }), true);
  assert.equal(canAccessTheme('premium', { isPremium: false, isDeluxe: false }), false);
  assert.equal(canAccessTheme('premium', { isPremium: true, isDeluxe: false }), true);
  assert.equal(canAccessTheme('premium', { isPremium: false, isDeluxe: true }), true);
  assert.equal(canAccessTheme('deluxe', { isPremium: true, isDeluxe: false }), false);
  assert.equal(canAccessTheme('deluxe', { isPremium: false, isDeluxe: true }), true);
  assert.equal(canAccessTheme('deluxe', { isPremium: false, isDeluxe: false, isAdmin: true }), true);
});

test('formatCoins formats integers and half coins accurately', () => {
  assert.equal(formatCoins(1200), '1,200');
  assert.equal(formatCoins(12.5), '12.5');
  assert.equal(formatCoins(-5), '0');
});

test('computeStreak calculates consecutive UTC days', () => {
  const days = ['2026-12-20T10:00:00Z', '2026-12-19T12:00:00Z', '2026-12-18T05:00:00Z', '2026-12-16T01:00:00Z'];
  assert.equal(computeStreak(days, '2026-12-20'), 3);
  assert.equal(computeStreak(['2026-12-19T10:00:00Z', '2026-12-18T10:00:00Z'], '2026-12-20'), 2);
  assert.equal(computeStreak([], '2026-12-20'), 0);
});

test('parseMessageTokens handles markdown, spoilers, mentions, and safe links', () => {
  const tokens = parseMessageTokens('Hi @nova **bold** *em* `code` ||secret|| https://example.com');
  assert.deepEqual(
    tokens.map((t) => t.type),
    ['text', 'mention', 'text', 'bold', 'text', 'italic', 'text', 'code', 'text', 'spoiler', 'text', 'link']
  );
  assert.equal(tokens[11].href, 'https://example.com/');
});

test('extractYouTubeId extracts valid 11-char IDs safely', () => {
  assert.equal(extractYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('javascript:alert(1)'), null);
  assert.equal(extractYouTubeId('https://example.com/watch?v=dQw4w9WgXcQ'), null);
});

test('parseSlashCommand parses built-in commands deterministically', () => {
  assert.deepEqual(parseSlashCommand('hello'), { handled: false });
  assert.deepEqual(parseSlashCommand('/roll 20', 0.5), {
    handled: true,
    type: 'roll',
    text: 'Rolled a 11 (1-20)',
  });
  assert.deepEqual(parseSlashCommand('/flip', 0.2), {
    handled: true,
    type: 'flip',
    text: 'Coin flip: Heads',
  });
  assert.deepEqual(parseSlashCommand('/ttt'), {
    handled: true,
    type: 'ttt',
    game: 'ttt',
    text: 'Started a game of Tic-Tac-Toe!',
  });
  assert.deepEqual(parseSlashCommand('/theme cyberpunk'), {
    handled: true,
    type: 'theme',
    themeId: 'cyberpunk',
  });
});
