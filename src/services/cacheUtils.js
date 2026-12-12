/**
 * Shared helpers for sessionStorage caching and JSON HTTP requests.
 */

const CACHE_PREFIX = 'plango:v1:';

export function readSessionCache(key, { allowExpired = false } = {}) {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    const raw = window.sessionStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !('data' in parsed)) return null;

    if (!allowExpired && parsed.expiresAt && Date.now() > parsed.expiresAt) {
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export function writeSessionCache(key, data, ttlMs = 30 * 60 * 1000) {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    const payload = {
      data,
      savedAt: Date.now(),
      expiresAt: ttlMs ? Date.now() + ttlMs : null,
    };
    window.sessionStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-browsing write errors
  }
}

export async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });

    if (response.status === 429) {
      throw new Error('Rate limit reached. Please wait a moment and try again.');
    }

    if (!response.ok) {
      throw new Error(`Request failed (${response.status} ${response.statusText || 'HTTP Error'}).`);
    }

    return await response.json();
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Request timed out. Please check your connection.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
