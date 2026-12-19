import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
  for (const key of [
    'VITE_TELEGRAM_BOT_USERNAME',
    'VITE_UMAMI_SCRIPT_URL',
    'VITE_UMAMI_WEBSITE_ID',
  ])
    vi.stubEnv(key, '');
  vi.stubEnv('PROD', true);
});
afterEach(() => vi.unstubAllEnvs());

describe('public deployment configuration', () => {
  it('has no operator destinations or analytics by default', async () => {
    const config = await import('./public');
    expect(config.analyticsScripts).toEqual([]);
    expect(config.telegramBotUrl).toBeUndefined();
    expect(config.telegramConnectUrl('ABC')).toBeUndefined();
  });
  it('uses the configured bot consistently and encodes binding codes', async () => {
    vi.stubEnv('VITE_TELEGRAM_BOT_USERNAME', ' @example_test_bot ');
    const config = await import('./public');
    expect(config.telegramBotUsername).toBe('example_test_bot');
    expect(config.telegramBotUrl).toBe('https://t.me/example_test_bot');
    expect(config.telegramConnectUrl('ABC &?')).toBe(
      'https://t.me/example_test_bot?start=ABC%20%26%3F',
    );
    expect(config.telegramConnectUrl(null)).toBeUndefined();
  });
  it.each(['https://t.me/other_bot', 'bad/name', 'tiny'])(
    'rejects invalid bot usernames: %s',
    async (username) => {
      vi.stubEnv('VITE_TELEGRAM_BOT_USERNAME', username);
      expect((await import('./public')).telegramBotUrl).toBeUndefined();
    },
  );
  it('requires both analytics settings', async () => {
    vi.stubEnv(
      'VITE_UMAMI_SCRIPT_URL',
      'https://analytics.example.com/script.js',
    );
    expect((await import('./public')).analyticsScripts).toEqual([]);
  });
  it('includes only the configured production analytics destination', async () => {
    vi.stubEnv(
      'VITE_UMAMI_SCRIPT_URL',
      'https://analytics.example.com/script.js',
    );
    vi.stubEnv('VITE_UMAMI_WEBSITE_ID', 'example-website');
    expect((await import('./public')).analyticsScripts).toEqual([
      {
        src: 'https://analytics.example.com/script.js',
        'data-website-id': 'example-website',
        defer: true,
      },
    ]);
    vi.stubEnv('PROD', false);
    vi.resetModules();
    expect((await import('./public')).analyticsScripts).toEqual([]);
  });
  it('ignores unsafe script URLs', async () => {
    vi.stubEnv('VITE_UMAMI_SCRIPT_URL', 'javascript:alert(1)');
    vi.stubEnv('VITE_UMAMI_WEBSITE_ID', 'example');
    const config = await import('./public');
    expect(config.analyticsScripts).toEqual([]);
  });
});
