const cfg = require('../../vercel.json');

describe('vercel.json', () => {
  test('SPA recebe headers anti-clickjacking', () => {
    const regra = cfg.headers.find((h) => h.source === '/(.*)');
    const h = Object.fromEntries(regra.headers.map(({ key, value }) => [key, value]));
    expect(h['X-Frame-Options']).toBe('DENY');
    expect(h['Content-Security-Policy']).toContain("frame-ancestors 'none'");
    expect(h['X-Content-Type-Options']).toBe('nosniff');
    expect(h['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
  });

  test('rewrites inalterados', () => {
    expect(cfg.rewrites).toEqual([
      { source: '/api/(.*)', destination: '/api/index' },
      { source: '/(.*)', destination: '/index.html' },
    ]);
  });
});
