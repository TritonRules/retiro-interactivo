/**
 * Recolector Madrid Open Data — agendas municipales (tier A).
 * Un fallo no se presenta como consulta reciente. La caché no acredita frescura.
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseJsonAllowingRawControlChars } from '../lib/parse-json.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '../..');
const cacheDir = join(root, 'automation/cache');

const USER_AGENT =
  'RetiroInteractivo/0.3 (+https://github.com/TritonRules; agenda educativa; contacto via repo)';

const BROWSER_FALLBACK_USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export const SOURCES = [
  {
    id: 'madrid-agenda-general',
    url: 'https://datos.madrid.es/egob/catalogo/300107-0-agenda-actividades-eventos.json',
    fallbackUrl:
      'https://datos.madrid.es/dataset/300107-0-agenda-actividades-eventos/resource/300107-5-agenda-actividades-eventos-json/download/300107-5-agenda-actividades-eventos-json',
  },
  {
    id: 'madrid-agenda-cultural-100',
    url: 'https://datos.madrid.es/egob/catalogo/206974-0-agenda-eventos-culturales-100.json',
    fallbackUrl:
      'https://datos.madrid.es/dataset/206974-0-agenda-eventos-culturales-100/resource/206974-0-agenda-eventos-culturales-100-json/download/206974-0-agenda-eventos-culturales-100-json',
  },
];

function readCacheMeta(sourceId) {
  const metaPath = join(cacheDir, `${sourceId}.meta.json`);
  if (!existsSync(metaPath)) return null;
  try {
    return JSON.parse(readFileSync(metaPath, 'utf8'));
  } catch {
    return null;
  }
}

export async function fetchWithRetry(
  url,
  {
    attempts = 4,
    fallbackUrl,
    fetchImpl = fetch,
    sleepImpl = (ms) => new Promise((r) => setTimeout(r, ms)),
    baseDelayMs = 750,
    timeoutMs = 45000,
    warn = console.warn,
  } = {},
) {
  let lastError;
  let useBrowserUa = false;
  let useFallbackUrl = false;

  for (let i = 0; i < attempts; i += 1) {
    const targetUrl = useFallbackUrl && fallbackUrl ? fallbackUrl : url;
    const headers = {
      'User-Agent': useBrowserUa ? BROWSER_FALLBACK_USER_AGENT : USER_AGENT,
      Accept: 'application/json, text/plain;q=0.9, */*;q=0.8',
      'Accept-Language': 'es-ES,es;q=0.9',
    };
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const res = await fetchImpl(targetUrl, {
        headers,
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        if (res.status === 403 || res.status === 429) {
          useBrowserUa = true;
          if (i >= 1 && fallbackUrl) useFallbackUrl = true;
        }
        throw new Error(`HTTP ${res.status} ${targetUrl}`);
      }
      const body = await res.text();
      return parseJsonAllowingRawControlChars(body, { warn });
    } catch (error) {
      lastError = error;
      if (i < attempts - 1) {
        const backoff = baseDelayMs * 2 ** i;
        await sleepImpl(backoff);
      }
    }
  }
  throw lastError;
}

export async function collectEvents({ offline = false, now = new Date() } = {}) {
  mkdirSync(cacheDir, { recursive: true });
  const collected = [];
  const attemptedAt = now.toISOString();

  for (const source of SOURCES) {
    const cachePath = join(cacheDir, `${source.id}.json`);
    if (offline) {
      if (!existsSync(cachePath)) {
        collected.push({
          sourceId: source.id,
          data: null,
          fromCache: true,
          complete: false,
          fetchedAt: null,
          lastSuccessfulFetchAt: readCacheMeta(source.id)?.fetchedAt ?? null,
          lastAttemptAt: attemptedAt,
          fetchError: 'offline-without-usable-success',
        });
        continue;
      }
      const data = JSON.parse(readFileSync(cachePath, 'utf8'));
      collected.push({
        sourceId: source.id,
        data,
        fromCache: true,
        complete: false,
        fetchedAt: null,
        lastSuccessfulFetchAt: readCacheMeta(source.id)?.fetchedAt ?? null,
        lastAttemptAt: attemptedAt,
        fetchError: 'offline',
      });
      continue;
    }
    try {
      const data = await fetchWithRetry(source.url, { fallbackUrl: source.fallbackUrl });
      const fetchedAt = new Date().toISOString();
      writeFileSync(cachePath, JSON.stringify(data), 'utf8');
      writeFileSync(
        join(cacheDir, `${source.id}.meta.json`),
        JSON.stringify({ sourceId: source.id, url: source.url, fetchedAt }, null, 2),
        'utf8',
      );
      collected.push({
        sourceId: source.id,
        data,
        fromCache: false,
        complete: true,
        fetchedAt,
        lastSuccessfulFetchAt: fetchedAt,
        lastAttemptAt: attemptedAt,
        fetchError: null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      let cached = null;
      if (existsSync(cachePath)) {
        try {
          cached = JSON.parse(readFileSync(cachePath, 'utf8'));
        } catch {
          cached = null;
        }
      }
      collected.push({
        sourceId: source.id,
        data: cached,
        fromCache: Boolean(cached),
        complete: false,
        fetchedAt: null,
        lastSuccessfulFetchAt: readCacheMeta(source.id)?.fetchedAt ?? null,
        lastAttemptAt: attemptedAt,
        fetchError: message,
      });
    }
  }
  return collected;
}
