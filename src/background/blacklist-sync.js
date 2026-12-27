/**
 * BloxSafe Guard — Community Blacklist Sync Manager
 * Fetches & caches open-source Discord/Roblox anti-phishing feeds from GitHub
 * (plus optional user-supplied custom JSON/TXT feed URLs).
 */
(function (root) {
  'use strict';

  const DEFAULT_COMMUNITY_FEEDS = Object.freeze([
    {
      id: 'discord-antiscam',
      name: 'Discord-AntiScam (GitHub)',
      url: 'https://raw.githubusercontent.com/Discord-AntiScam/scam-links/main/list.json'
    },
    {
      id: 'discord-phishing-links',
      name: 'discord-phishing-links (GitHub)',
      url: 'https://raw.githubusercontent.com/nikolaischunk/discord-phishing-links/main/domain-list.json'
    }
  ]);

  const MAX_STORED_DOMAINS = 150000;
  const FETCH_TIMEOUT_MS = 12000;

  /**
   * Normalizes a single raw line/entry from JSON, TXT, hosts-file, or Adblock list
   * into a clean lowercase hostname (or null if invalid/unsafe).
   */
  function normalizeDomainEntry(entry, detector) {
    if (!entry || typeof entry !== 'string') return null;
    let s = entry.trim().toLowerCase();
    if (!s || s.startsWith('#') || s.startsWith('!') || s.startsWith('//')) return null;

    // Strip hosts-file prefix ("0.0.0.0 bad.com" or "127.0.0.1 bad.com")
    s = s.replace(/^(?:0\.0\.0\.0|127\.0\.0\.1)\s+/, '');
    // Strip Adblock syntax ("||bad.com^")
    s = s.replace(/^\|\|/, '').replace(/\^.*$/, '');
    // Strip protocol & path if full URL was listed
    s = s.replace(/^https?:\/\//, '').split(/[/?#]/)[0].split(':')[0];
    // Strip leading wildcard/dot
    s = s.replace(/^\*+\./, '').replace(/^\.+|\.+$/g, '');

    if (!s || s.length < 4 || s.length > 253 || !s.includes('.')) return null;
    if (!/^[a-z0-9.-]+$/.test(s)) return null;

    // Safety guard: NEVER allow a community feed to block official Roblox or major trusted roots
    if (detector) {
      if (detector.hostMatchesAny(s, detector.OFFICIAL_ROBLOX_ROOTS)) return null;
      if (detector.hostMatchesAny(s, detector.TRUSTED_GENERAL_ROOTS)) return null;
      if (detector.isLocalOrSafeInternal(s)) return null;
    }

    return s;
  }

  /**
   * Parses JSON array, JSON object ({ domains / list / urls }), or plain text feed.
   */
  function parseFeedText(rawText, detector) {
    const out = [];
    if (!rawText || typeof rawText !== 'string') return out;
    const trimmed = rawText.trim();
    if (!trimmed) return out;

    let items = null;
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          items = parsed;
        } else if (parsed && typeof parsed === 'object') {
          if (Array.isArray(parsed.domains)) items = parsed.domains;
          else if (Array.isArray(parsed.list)) items = parsed.list;
          else if (Array.isArray(parsed.urls)) items = parsed.urls;
          else if (Array.isArray(parsed.scamDomains)) items = parsed.scamDomains;
        }
      } catch (_) {
        items = null;
      }
    }

    if (!items) {
      items = trimmed.split(/\r?\n/);
    }

    for (const item of items) {
      const normalized = normalizeDomainEntry(item, detector);
      if (normalized) out.push(normalized);
      if (out.length >= MAX_STORED_DOMAINS) break;
    }

    return out;
  }

  async function fetchSingleFeed(url, detector) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        method: 'GET',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        signal: controller.signal
      });
      if (!res.ok) {
        return { ok: false, url, error: `HTTP ${res.status}`, domains: [] };
      }
      const text = await res.text();
      const domains = parseFeedText(text, detector);
      return { ok: true, url, count: domains.length, domains };
    } catch (err) {
      return { ok: false, url, error: err && err.message ? err.message : 'Fetch error', domains: [] };
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Downloads and merges all default + custom community feeds into a deduplicated Set.
   */
  async function syncAllFeeds(customFeedUrls = [], detector = root.BloxSafeDetector) {
    const feedList = [
      ...DEFAULT_COMMUNITY_FEEDS.map((f) => ({ name: f.name, url: f.url })),
      ...customFeedUrls
        .filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim()))
        .map((u) => ({ name: 'Nguồn tùy chỉnh', url: u.trim() }))
    ];

    const results = await Promise.all(feedList.map((f) => fetchSingleFeed(f.url, detector)));
    const merged = new Set();
    const feedStatus = [];

    for (let i = 0; i < results.length; i++) {
      const r = results[i];
      const meta = feedList[i];
      feedStatus.push({
        name: meta.name,
        url: meta.url,
        ok: r.ok,
        count: r.ok ? r.count : 0,
        error: r.ok ? null : r.error
      });
      if (r.ok) {
        for (const d of r.domains) {
          if (merged.size >= MAX_STORED_DOMAINS) break;
          merged.add(d);
        }
      }
    }

    const anySucceeded = feedStatus.some((s) => s.ok);
    return {
      ok: anySucceeded,
      domainSet: merged,
      totalCount: merged.size,
      feedStatus,
      syncedAt: Date.now()
    };
  }

  const api = {
    DEFAULT_COMMUNITY_FEEDS,
    normalizeDomainEntry,
    parseFeedText,
    syncAllFeeds
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.BloxSafeBlacklistSync = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
