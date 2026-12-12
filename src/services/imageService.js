import { fetchJsonWithTimeout, readSessionCache, writeSessionCache } from './cacheUtils';

const WIKI_SUMMARY_BASE = 'https://en.wikipedia.org/api/rest_v1/page/summary';
const memorySummaryCache = new Map();
const inFlightSummaryRequests = new Map();

function isScenicPhotoUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const lower = url.toLowerCase();
  if (lower.includes('.svg') || lower.includes('locator') || lower.includes('location_map')) {
    return false;
  }
  return true;
}

async function fetchWikiSummary(slug) {
  return fetchJsonWithTimeout(`${WIKI_SUMMARY_BASE}/${encodeURIComponent(slug)}`, {
    headers: { Accept: 'application/json' },
  });
}

/**
 * Fetch extra destination summary & image from Wikipedia REST page-summary API.
 * Deduplicates concurrent callers, skips SVG locator maps, and falls back to
 * sessionStorage, then local JSON image/description.
 */
export async function getDestinationSummary(destination) {
  if (!destination) {
    throw new Error('No destination provided.');
  }

  if (memorySummaryCache.has(destination.id)) {
    return memorySummaryCache.get(destination.id);
  }

  if (inFlightSummaryRequests.has(destination.id)) {
    return inFlightSummaryRequests.get(destination.id);
  }

  const wikiSlug = destination.wikiTitle || destination.name.replace(/\s+/g, '_');
  const cacheKey = `wiki:v3:${destination.id}`;
  const cached = readSessionCache(cacheKey);
  if (cached) {
    const result = { ...cached, source: 'cache' };
    memorySummaryCache.set(destination.id, result);
    return result;
  }

  const requestPromise = (async () => {
    try {
      const data = await fetchWikiSummary(wikiSlug);
      const primaryImg = data.originalimage?.source || data.thumbnail?.source;
      let resolvedImage = isScenicPhotoUrl(primaryImg) ? primaryImg : null;

      if (!resolvedImage && destination.photoWikiTitle) {
        try {
          const photoData = await fetchWikiSummary(destination.photoWikiTitle);
          const altImg = photoData.originalimage?.source || photoData.thumbnail?.source;
          if (isScenicPhotoUrl(altImg)) {
            resolvedImage = altImg;
          }
        } catch {
          // Ignore secondary photo lookup errors and use local fallback
        }
      }

      const summary = {
        title: data.title || destination.name,
        extract: data.extract || destination.description,
        imageUrl: resolvedImage || destination.image,
        fallbackImageUrl: destination.image,
        wikiUrl: data.content_urls?.desktop?.page || null,
        source: 'live',
      };

      writeSessionCache(cacheKey, summary, 24 * 60 * 60 * 1000);
      memorySummaryCache.set(destination.id, summary);
      return summary;
    } catch {
      const stale = readSessionCache(cacheKey, { allowExpired: true });
      if (stale) {
        const result = { ...stale, source: 'cache' };
        memorySummaryCache.set(destination.id, result);
        return result;
      }

      return {
        title: destination.name,
        extract: destination.description,
        imageUrl: destination.image,
        fallbackImageUrl: destination.image,
        wikiUrl: null,
        source: 'fallback-json',
      };
    }
  })();

  inFlightSummaryRequests.set(destination.id, requestPromise);

  try {
    return await requestPromise;
  } finally {
    inFlightSummaryRequests.delete(destination.id);
  }
}
