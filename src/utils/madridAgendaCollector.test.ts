import { describe, expect, it } from 'vitest';
import { fetchWithRetry, SOURCES } from '../../automation/collectors/madrid-open-data-agenda.mjs';

function mockResponse(status: number, body: string) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => body,
  };
}

describe('fetchWithRetry (agenda Madrid Open Data)', () => {
  it('declara URLs principales y de respaldo para todas las fuentes', () => {
    expect(SOURCES.length).toBeGreaterThanOrEqual(2);
    for (const source of SOURCES) {
      expect(source.url).toMatch(/^https:\/\/datos\.madrid\.es\//);
      expect(source.fallbackUrl).toMatch(/^https:\/\/datos\.madrid\.es\//);
    }
  });

  it('reintenta con User-Agent de navegador tras un HTTP 403 y devuelve el JSON', async () => {
    const calls: { url: string; ua: string }[] = [];
    const fetchImpl = async (url: string, init?: { headers?: Record<string, string> }) => {
      calls.push({ url, ua: init?.headers?.['User-Agent'] ?? '' });
      if (calls.length === 1) return mockResponse(403, 'Forbidden');
      return mockResponse(200, JSON.stringify({ '@graph': [{ id: '1' }] }));
    };

    const data = await fetchWithRetry('https://datos.madrid.es/primary.json', {
      fallbackUrl: 'https://datos.madrid.es/fallback.json',
      fetchImpl,
      sleepImpl: async () => {},
      attempts: 3,
    });

    expect(data).toEqual({ '@graph': [{ id: '1' }] });
    expect(calls).toHaveLength(2);
    expect(calls[0].ua).toContain('RetiroInteractivo');
    expect(calls[1].ua).toContain('Mozilla/5.0');
  });

  it('cambia a fallbackUrl si el HTTP 403 persiste tras el segundo intento', async () => {
    const urls: string[] = [];
    const fetchImpl = async (url: string) => {
      urls.push(url);
      if (urls.length < 3) return mockResponse(403, 'Forbidden');
      return mockResponse(200, JSON.stringify({ '@graph': [] }));
    };

    const data = await fetchWithRetry('https://datos.madrid.es/primary.json', {
      fallbackUrl: 'https://datos.madrid.es/fallback.json',
      fetchImpl,
      sleepImpl: async () => {},
      attempts: 4,
    });

    expect(data).toEqual({ '@graph': [] });
    expect(urls).toEqual([
      'https://datos.madrid.es/primary.json',
      'https://datos.madrid.es/primary.json',
      'https://datos.madrid.es/fallback.json',
    ]);
  });

  it('propaga el error HTTP 403 cuando agota todos los reintentos', async () => {
    const fetchImpl = async () => mockResponse(403, 'Forbidden');
    await expect(
      fetchWithRetry('https://datos.madrid.es/primary.json', {
        fallbackUrl: 'https://datos.madrid.es/fallback.json',
        fetchImpl,
        sleepImpl: async () => {},
        attempts: 3,
      }),
    ).rejects.toThrow(/HTTP 403/);
  });
});
