/**
 * BloxSafe Guard — Background Service Worker (Manifest V3)
 * Handles:
 *  - Layer 2: webNavigation.onBeforeNavigate blocking & direct Roblox App launch
 *  - Safe URL Shortener redirect unshortening (credentials: 'omit', never fetches IP loggers)
 *  - Community Blacklist auto-sync (every 12 hours via chrome.alarms) + O(1) in-memory Set
 *  - Bilingual auto-detection (vi / en) + Android mobile API capability guards
 */
'use strict';

importScripts('../core/i18n.js', '../core/detector.js', './blacklist-sync.js');

const I18n = self.BloxSafeI18n;
const Detector = self.BloxSafeDetector;
const BlacklistSync = self.BloxSafeBlacklistSync;

const SYNC_ALARM_NAME = 'bloxsafe_community_sync';
const SYNC_INTERVAL_MINUTES = 720; // 12 hours
const MAX_HISTORY_ITEMS = 80;
const ALLOW_ONCE_TTL_MS = 2 * 60 * 1000;
const SKIP_APP_LAUNCH_TTL_MS = 60 * 1000;
const MAX_REDIRECT_HOPS = 6;
const REDIRECT_TIMEOUT_MS = 5000;

const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  layer1Enabled: true,
  layer2Enabled: true,
  layer3Enabled: true,
  directAppLaunchEnabled: true,
  communitySyncEnabled: true,
  language: 'auto', // 'auto' | 'vi' | 'en'
  customBlacklist: [],
  customWhitelist: [],
  customFeedUrls: []
});

const DEFAULT_STATS = Object.freeze({
  blockedCount: 0,
  verifiedCount: 0
});

let initPromise = null;
let settings = { ...DEFAULT_SETTINGS };
let stats = { ...DEFAULT_STATS };
let history = [];
let communityDomainSet = new Set();
let communityMeta = {
  totalCount: 0,
  lastSyncedAt: 0,
  feedStatus: [],
  syncing: false
};
const allowOnceMap = new Map();
const skipAppLaunchMap = new Map();

function getActiveLang() {
  return I18n.resolveLanguage(settings.language);
}

function shouldSkipAppLaunch(url) {
  if (!url) return false;
  const expiry = skipAppLaunchMap.get(url);
  if (!expiry) return false;
  if (Date.now() > expiry) {
    skipAppLaunchMap.delete(url);
    return false;
  }
  return true;
}

// =========================================================================
// Initialization & Storage Hydration
// =========================================================================
function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      const data = await chrome.storage.local.get([
        'settings',
        'stats',
        'history',
        'communityDomainsText',
        'communityMeta'
      ]);

      if (data.settings && typeof data.settings === 'object') {
        settings = { ...DEFAULT_SETTINGS, ...data.settings };
      }
      if (data.stats && typeof data.stats === 'object') {
        stats = { ...DEFAULT_STATS, ...data.stats };
      }
      if (Array.isArray(data.history)) {
        history = data.history.slice(0, MAX_HISTORY_ITEMS);
      }
      if (typeof data.communityDomainsText === 'string' && data.communityDomainsText.length > 0) {
        const lines = data.communityDomainsText.split('\n');
        communityDomainSet = new Set(lines.filter(Boolean));
      }
      if (data.communityMeta && typeof data.communityMeta === 'object') {
        communityMeta = { ...communityMeta, ...data.communityMeta, syncing: false };
      }

      updateActionBadge();

      if (settings.communitySyncEnabled && communityDomainSet.size === 0 && !communityMeta.lastSyncedAt) {
        runCommunitySync().catch(() => {});
      }
    })();
  }
  return initPromise;
}

async function saveSettings() {
  await chrome.storage.local.set({ settings });
  updateActionBadge();
  registerContextMenu();
}

async function saveStatsAndHistory() {
  await chrome.storage.local.set({
    stats,
    history: history.slice(0, MAX_HISTORY_ITEMS)
  });
  updateActionBadge();
}

function updateActionBadge() {
  try {
    if (!chrome.action || !chrome.action.setBadgeText) return;
    if (!settings.enabled) {
      chrome.action.setBadgeText({ text: 'OFF' });
      chrome.action.setBadgeBackgroundColor({ color: '#64748b' });
      return;
    }
    const count = stats.blockedCount || 0;
    chrome.action.setBadgeText({ text: count > 0 ? (count > 99 ? '99+' : String(count)) : '' });
    chrome.action.setBadgeBackgroundColor({ color: '#dc2626' });
  } catch (_) {}
}

function registerContextMenu() {
  try {
    // Guarded for Android Chromium browsers (Kiwi / Mises) where contextMenus may be limited
    if (!chrome.contextMenus || typeof chrome.contextMenus.removeAll !== 'function') return;
    const lang = getActiveLang();
    chrome.contextMenus.removeAll(() => {
      try {
        chrome.contextMenus.create({
          id: 'bloxsafe-inspect-link',
          title: I18n.t(lang, 'ctx_inspect_link'),
          contexts: ['link']
        });
      } catch (_) {}
    });
  } catch (_) {}
}

function isTemporarilyAllowed(hostname) {
  if (!hostname) return false;
  const h = hostname.toLowerCase();
  const expiry = allowOnceMap.get(h);
  if (!expiry) return false;
  if (Date.now() > expiry) {
    allowOnceMap.delete(h);
    return false;
  }
  return true;
}

async function recordBlockedEvent(entry) {
  stats.blockedCount = (stats.blockedCount || 0) + 1;
  history.unshift({
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    url: entry.url || '',
    defangedUrl: Detector.defangUrl(entry.url || ''),
    hostname: entry.hostname || '',
    title: entry.title || I18n.t(getActiveLang(), 'layer_2_tab'),
    reasons: Array.isArray(entry.reasons) ? entry.reasons.slice(0, 4) : [],
    layer: entry.layer || I18n.t(getActiveLang(), 'layer_2_tab'),
    redirectChain: Array.isArray(entry.redirectChain) ? entry.redirectChain : []
  });
  if (history.length > MAX_HISTORY_ITEMS) {
    history = history.slice(0, MAX_HISTORY_ITEMS);
  }
  await saveStatsAndHistory();
}

// =========================================================================
// Community Blacklist Sync
// =========================================================================
async function runCommunitySync() {
  if (communityMeta.syncing) return communityMeta;
  communityMeta.syncing = true;

  try {
    const res = await BlacklistSync.syncAllFeeds(settings.customFeedUrls || [], Detector);
    if (res.ok && res.totalCount > 0) {
      communityDomainSet = res.domainSet;
      communityMeta = {
        totalCount: res.totalCount,
        lastSyncedAt: res.syncedAt,
        feedStatus: res.feedStatus,
        syncing: false
      };
      const domainsText = Array.from(communityDomainSet).join('\n');
      await chrome.storage.local.set({
        communityDomainsText: domainsText,
        communityMeta
      });
    } else {
      communityMeta = {
        ...communityMeta,
        feedStatus: res.feedStatus,
        syncing: false
      };
      await chrome.storage.local.set({ communityMeta });
    }
  } catch (_) {
    communityMeta.syncing = false;
  }

  return communityMeta;
}

// =========================================================================
// Safe Redirect Chain Resolver (never sends cookies, never fetches IP loggers)
// =========================================================================
function analyzeWithState(rawUrl, extraOptions = {}) {
  return Detector.analyzeUrl(rawUrl, {
    ...extraOptions,
    lang: extraOptions.lang || getActiveLang(),
    customBlacklist: settings.customBlacklist,
    customWhitelist: settings.customWhitelist,
    communityBlacklist: settings.communitySyncEnabled ? communityDomainSet : null
  });
}

async function fetchOneRedirectHop(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REDIRECT_TIMEOUT_MS);
  try {
    let res = await fetch(url, {
      method: 'HEAD',
      redirect: 'manual',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: controller.signal
    });

    if (res.status === 405 || res.status === 403 || res.status === 400) {
      res = await fetch(url, {
        method: 'GET',
        redirect: 'manual',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        signal: controller.signal
      });
      if (res.body && typeof res.body.cancel === 'function') {
        res.body.cancel().catch(() => {});
      }
    }

    const location = res.headers.get('location');
    if (location && res.status >= 300 && res.status < 400) {
      const nextUrl = new URL(location, url).href;
      return { redirected: true, status: res.status, nextUrl };
    }
    return { redirected: false, status: res.status, nextUrl: null };
  } catch (err) {
    return { redirected: false, error: err && err.message ? err.message : 'Timeout/Network error', nextUrl: null };
  } finally {
    clearTimeout(timer);
  }
}

async function resolveAndAnalyzeUrl(rawUrl, options = {}) {
  const lang = options.lang || getActiveLang();
  const initial = analyzeWithState(rawUrl, { ...options, lang });
  const chain = [initial.normalizedUrl || rawUrl];

  const shouldResolve = Boolean(options.resolveRedirects) &&
    initial.isShortener &&
    !initial.isIpLogger &&
    initial.risk !== Detector.RISK.DANGER;

  if (!shouldResolve) {
    return { analysis: initial, redirectChain: chain, resolved: false };
  }

  let currentUrl = initial.normalizedUrl;
  let finalAnalysis = initial;
  let resolveError = null;

  for (let hop = 0; hop < MAX_REDIRECT_HOPS; hop++) {
    const step = await fetchOneRedirectHop(currentUrl);
    if (step.error) {
      resolveError = step.error;
      break;
    }
    if (!step.redirected || !step.nextUrl) break;
    if (chain.includes(step.nextUrl)) break;

    chain.push(step.nextUrl);
    const hopAnalysis = analyzeWithState(step.nextUrl, {
      surroundingText: options.surroundingText,
      lang
    });

    finalAnalysis = hopAnalysis;
    currentUrl = hopAnalysis.normalizedUrl || step.nextUrl;

    if (hopAnalysis.isIpLogger || hopAnalysis.risk === Detector.RISK.DANGER) break;
    if (!hopAnalysis.isShortener && hopAnalysis.isOfficialRoblox) break;
  }

  if (chain.length === 1 && resolveError) {
    finalAnalysis = {
      ...initial,
      reasons: [
        ...initial.reasons,
        {
          code: 'UNSHORTEN_FAILED',
          severity: 'warning',
          message: lang === 'en'
            ? `Could not resolve shortener (${resolveError}). Ask the host for their Roblox username instead of clicking.`
            : `Không thể tự giải mã link rút gọn (${resolveError}). Nên hỏi thẳng Username Roblox của chủ phòng thay vì bấm link.`
        }
      ]
    };
  }

  return {
    analysis: finalAnalysis,
    redirectChain: chain,
    resolved: chain.length > 1,
    resolveError
  };
}

// =========================================================================
// Layer 2: Navigation Interceptor & Direct App Launcher
// =========================================================================
function buildBlockedPageUrl(payload) {
  const base = chrome.runtime.getURL('src/blocked/blocked.html');
  const params = new URLSearchParams();
  params.set('data', JSON.stringify({ ...payload, lang: getActiveLang() }));
  return `${base}?${params.toString()}`;
}

function buildLauncherPageUrl(payload) {
  const base = chrome.runtime.getURL('src/launcher/launch.html');
  const params = new URLSearchParams();
  params.set('data', JSON.stringify({ ...payload, lang: getActiveLang() }));
  return `${base}?${params.toString()}`;
}

chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0) return;
  const targetUrl = details.url || '';
  if (!/^https?:\/\//i.test(targetUrl)) return;

  await ensureInitialized();
  if (!settings.enabled || !settings.layer2Enabled) return;

  const lang = getActiveLang();
  const result = analyzeWithState(targetUrl, { lang });

  if (result.hostname && isTemporarilyAllowed(result.hostname)) {
    return;
  }

  if (result.risk === Detector.RISK.SAFE && result.isOfficialRoblox) {
    stats.verifiedCount = (stats.verifiedCount || 0) + 1;
    chrome.storage.local.set({ stats }).catch(() => {});

    const info = result.robloxInfo;
    if (
      settings.directAppLaunchEnabled !== false &&
      info &&
      info.isPrivateServer &&
      info.appLaunchUrl &&
      !shouldSkipAppLaunch(targetUrl) &&
      !shouldSkipAppLaunch(info.safeJoinUrl)
    ) {
      const launcherUrl = buildLauncherPageUrl({
        webUrl: info.safeJoinUrl || targetUrl,
        appUrl: info.appLaunchUrl,
        category: info.category,
        placeName: info.placeName || ''
      });
      chrome.tabs.update(details.tabId, { url: launcherUrl }).catch(() => {});
    }
    return;
  }

  if (result.risk === Detector.RISK.DANGER) {
    const payload = {
      url: targetUrl,
      hostname: result.hostname,
      decodedHostname: result.decodedHostname,
      title: result.title,
      reasons: result.reasons.map((r) => r.message),
      layer: I18n.t(lang, 'layer_2_tab'),
      redirectChain: [targetUrl]
    };

    chrome.tabs.update(details.tabId, { url: buildBlockedPageUrl(payload) }).catch(() => {});
    await recordBlockedEvent(payload);
    return;
  }

  if (result.isShortener) {
    const resolved = await resolveAndAnalyzeUrl(targetUrl, { resolveRedirects: true, lang });
    if (resolved.analysis.risk === Detector.RISK.DANGER) {
      if (resolved.analysis.hostname && isTemporarilyAllowed(resolved.analysis.hostname)) {
        return;
      }
      const payload = {
        url: resolved.analysis.normalizedUrl || targetUrl,
        hostname: resolved.analysis.hostname || result.hostname,
        decodedHostname: resolved.analysis.decodedHostname || result.decodedHostname,
        title: I18n.t(lang, 'shortener_blocked_prefix', { title: resolved.analysis.title }),
        reasons: resolved.analysis.reasons.map((r) => r.message),
        layer: I18n.t(lang, 'layer_2_unshorten'),
        redirectChain: resolved.redirectChain
      };
      chrome.tabs.update(details.tabId, { url: buildBlockedPageUrl(payload) }).catch(() => {});
      await recordBlockedEvent(payload);
    }
  }
});

// =========================================================================
// Lifecycle: Install, Startup, Alarms, Context Menus
// =========================================================================
chrome.runtime.onInstalled.addListener(async () => {
  await ensureInitialized();

  try {
    if (chrome.alarms && chrome.alarms.create) {
      chrome.alarms.create(SYNC_ALARM_NAME, {
        delayInMinutes: 1,
        periodInMinutes: SYNC_INTERVAL_MINUTES
      });
    }
  } catch (_) {}

  registerContextMenu();

  if (settings.communitySyncEnabled) {
    runCommunitySync().catch(() => {});
  }
});

chrome.runtime.onStartup.addListener(async () => {
  await ensureInitialized();
  registerContextMenu();
  try {
    if (chrome.alarms && chrome.alarms.get) {
      chrome.alarms.get(SYNC_ALARM_NAME, (alarm) => {
        if (!alarm) {
          chrome.alarms.create(SYNC_ALARM_NAME, { periodInMinutes: SYNC_INTERVAL_MINUTES });
        }
      });
    }
  } catch (_) {}
});

if (chrome.alarms && chrome.alarms.onAlarm) {
  chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === SYNC_ALARM_NAME) {
      await ensureInitialized();
      if (settings.communitySyncEnabled) {
        await runCommunitySync();
      }
    }
  });
}

if (chrome.contextMenus && chrome.contextMenus.onClicked) {
  chrome.contextMenus.onClicked.addListener(async (info) => {
    if (info.menuItemId !== 'bloxsafe-inspect-link' || !info.linkUrl) return;
    await ensureInitialized();

    const lang = getActiveLang();
    const { analysis, redirectChain } = await resolveAndAnalyzeUrl(info.linkUrl, {
      resolveRedirects: true,
      lang
    });

    if (analysis.risk === Detector.RISK.DANGER) {
      const payload = {
        url: analysis.normalizedUrl || info.linkUrl,
        hostname: analysis.hostname,
        decodedHostname: analysis.decodedHostname,
        title: analysis.title,
        reasons: analysis.reasons.map((r) => r.message),
        layer: I18n.t(lang, 'layer_ctx'),
        redirectChain
      };
      chrome.tabs.create({ url: buildBlockedPageUrl(payload) }).catch(() => {});
      return;
    }

    if (chrome.notifications && typeof chrome.notifications.create === 'function') {
      const iconUrl = chrome.runtime.getURL('icons/icon128.png');
      const message = analysis.reasons.length
        ? analysis.reasons[0].message
        : `${analysis.decodedHostname || info.linkUrl}`;

      chrome.notifications.create({
        type: 'basic',
        iconUrl,
        title: `BloxSafe Guard — ${analysis.title}`,
        message
      });
    }
  });
}

// =========================================================================
// Message Router
// =========================================================================
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    await ensureInitialized();
    const lang = getActiveLang();

    switch (msg && msg.type) {
      case 'GET_STATE': {
        sendResponse({
          ok: true,
          settings,
          resolvedLang: lang,
          stats,
          history,
          communityMeta
        });
        return;
      }

      case 'UPDATE_SETTINGS': {
        const patch = msg.patch || {};
        settings = { ...settings, ...patch };
        await saveSettings();
        sendResponse({ ok: true, settings, resolvedLang: getActiveLang() });
        return;
      }

      case 'CHECK_URL': {
        const res = await resolveAndAnalyzeUrl(msg.url, {
          visibleText: msg.visibleText,
          surroundingText: msg.surroundingText,
          resolveRedirects: Boolean(msg.resolveRedirects),
          lang
        });
        if (res.analysis.risk === Detector.RISK.SAFE && res.analysis.isOfficialRoblox) {
          stats.verifiedCount = (stats.verifiedCount || 0) + 1;
          chrome.storage.local.set({ stats }).catch(() => {});
        }
        sendResponse({ ok: true, ...res });
        return;
      }

      case 'CHECK_URL_BATCH': {
        const urls = Array.isArray(msg.urls) ? msg.urls.slice(0, 100) : [];
        const matches = {};
        for (const u of urls) {
          const r = analyzeWithState(u, { lang });
          if (r.risk === Detector.RISK.DANGER || r.risk === Detector.RISK.WARNING) {
            matches[u] = r;
          }
        }
        sendResponse({ ok: true, matches });
        return;
      }

      case 'LOG_BLOCKED_EVENT': {
        await recordBlockedEvent({
          url: msg.url,
          hostname: msg.hostname,
          title: msg.title,
          reasons: msg.reasons,
          layer: msg.layer || I18n.t(lang, 'layer_1_click'),
          redirectChain: msg.redirectChain || []
        });
        sendResponse({ ok: true, stats });
        return;
      }

      case 'REPORT_DOM_CLONE': {
        await recordBlockedEvent({
          url: msg.url,
          hostname: msg.hostname,
          title: I18n.t(lang, 'dom_clone_history_title'),
          reasons: msg.reasons || [I18n.t(lang, 'clone_subtitle')],
          layer: I18n.t(lang, 'layer_3_dom')
        });
        sendResponse({ ok: true, stats });
        return;
      }

      case 'SYNC_COMMUNITY_LIST': {
        const meta = await runCommunitySync();
        sendResponse({ ok: true, communityMeta: meta });
        return;
      }

      case 'CLEAR_HISTORY': {
        history = [];
        await saveStatsAndHistory();
        sendResponse({ ok: true });
        return;
      }

      case 'ALLOW_ONCE': {
        const host = String(msg.hostname || '').toLowerCase().trim();
        if (host) {
          allowOnceMap.set(host, Date.now() + ALLOW_ONCE_TTL_MS);
        }
        sendResponse({ ok: true });
        return;
      }

      case 'SKIP_APP_LAUNCH_ONCE': {
        const skipUrl = String(msg.url || '').trim();
        if (skipUrl) {
          skipAppLaunchMap.set(skipUrl, Date.now() + SKIP_APP_LAUNCH_TTL_MS);
        }
        sendResponse({ ok: true });
        return;
      }

      case 'ADD_CUSTOM_BLACKLIST': {
        const domain = BlacklistSync.normalizeDomainEntry(msg.domain, Detector);
        if (!domain) {
          sendResponse({ ok: false, error: I18n.t(lang, 'toast_invalid_domain') });
          return;
        }
        if (!settings.customBlacklist.includes(domain)) {
          settings.customBlacklist = [domain, ...settings.customBlacklist];
          settings.customWhitelist = settings.customWhitelist.filter((d) => d !== domain);
          await saveSettings();
        }
        sendResponse({ ok: true, settings });
        return;
      }

      case 'REMOVE_CUSTOM_BLACKLIST': {
        const target = String(msg.domain || '').toLowerCase();
        settings.customBlacklist = settings.customBlacklist.filter((d) => d !== target);
        await saveSettings();
        sendResponse({ ok: true, settings });
        return;
      }

      case 'ADD_CUSTOM_WHITELIST': {
        const domain = BlacklistSync.normalizeDomainEntry(msg.domain, null);
        if (!domain) {
          sendResponse({ ok: false, error: I18n.t(lang, 'toast_invalid_domain') });
          return;
        }
        if (!settings.customWhitelist.includes(domain)) {
          settings.customWhitelist = [domain, ...settings.customWhitelist];
          settings.customBlacklist = settings.customBlacklist.filter((d) => d !== domain);
          await saveSettings();
        }
        sendResponse({ ok: true, settings });
        return;
      }

      case 'REMOVE_CUSTOM_WHITELIST': {
        const target = String(msg.domain || '').toLowerCase();
        settings.customWhitelist = settings.customWhitelist.filter((d) => d !== target);
        await saveSettings();
        sendResponse({ ok: true, settings });
        return;
      }

      case 'ADD_CUSTOM_FEED': {
        const feedUrl = String(msg.url || '').trim();
        if (!/^https?:\/\//i.test(feedUrl)) {
          sendResponse({ ok: false, error: I18n.t(lang, 'toast_invalid_feed') });
          return;
        }
        if (!settings.customFeedUrls.includes(feedUrl)) {
          settings.customFeedUrls = [...settings.customFeedUrls, feedUrl];
          await saveSettings();
        }
        const meta = await runCommunitySync();
        sendResponse({ ok: true, settings, communityMeta: meta });
        return;
      }

      case 'REMOVE_CUSTOM_FEED': {
        const feedUrl = String(msg.url || '').trim();
        settings.customFeedUrls = settings.customFeedUrls.filter((u) => u !== feedUrl);
        await saveSettings();
        const meta = await runCommunitySync();
        sendResponse({ ok: true, settings, communityMeta: meta });
        return;
      }

      default:
        sendResponse({ ok: false, error: 'Unknown message type' });
    }
  })().catch((err) => {
    sendResponse({ ok: false, error: err && err.message ? err.message : 'Internal error' });
  });
  return true;
});
