/**
 * BloxSafe Guard — Core Phishing & Fake Roblox VIP Server Link Detection Engine
 * Supports bilingual output (lang: 'vi' | 'en').
 * Works identically across:
 *  - Chrome MV3 Background Service Worker (importScripts)
 *  - Chrome MV3 Content Scripts (globalThis.BloxSafeDetector)
 *  - Extension UI pages (window.BloxSafeDetector)
 *  - Node.js unit tests (module.exports)
 */
(function (root) {
  'use strict';

  const RISK = Object.freeze({
    SAFE: 'safe',
    NEUTRAL: 'neutral',
    WARNING: 'warning',
    DANGER: 'danger'
  });

  // Official Roblox Place IDs for Blox Fruits (bilingual labels)
  const BLOX_FRUITS_PLACES = Object.freeze({
    '2753915549': {
      vi: 'Blox Fruits (Sea 1 / Trang chính)',
      en: 'Blox Fruits (First Sea / Main)'
    },
    '4442272183': {
      vi: 'Blox Fruits (Sea 2)',
      en: 'Blox Fruits (Second Sea)'
    },
    '7449423635': {
      vi: 'Blox Fruits (Sea 3 — Săn Leviathan)',
      en: 'Blox Fruits (Third Sea — Leviathan Hunt)'
    }
  });

  const OFFICIAL_ROBLOX_ROOTS = Object.freeze([
    'roblox.com',
    'ro.blox.com',
    'rbxcdn.com'
  ]);

  const TRUSTED_GENERAL_ROOTS = Object.freeze([
    'google.com',
    'youtube.com',
    'youtu.be',
    'discord.com',
    'discord.gg',
    'discordapp.com',
    'facebook.com',
    'fb.com',
    'messenger.com',
    'zalo.me',
    'zalo.vn',
    'zaloapp.com',
    'instagram.com',
    'telegram.org',
    'fandom.com',
    'wikipedia.org',
    'reddit.com',
    'redd.it',
    'twitter.com',
    'x.com',
    'tiktok.com',
    'twitch.tv',
    'github.com',
    'raw.githubusercontent.com',
    'steamcommunity.com',
    'microsoft.com',
    'apple.com',
    'play.google.com',
    'rolimons.com',
    'blox.link',
    'rover.link'
  ]);

  const EMBED_SPOOF_SHORTENERS = Object.freeze([
    'psce.pw',
    'pse.is',
    'psee.io',
    'picsee.io',
    'picsee.co'
  ]);

  const SHORTENER_DOMAINS = Object.freeze([
    'bit.ly', 'bitly.com', 'tinyurl.com', 't.co', 'is.gd', 'v.gd',
    'rb.gy', 'cutt.ly', 'cutt.us', 'shorturl.at', 'rebrand.ly',
    'tiny.cc', 'tiny.pl', 'bit.do', 's.id', 'clck.ru', 't.ly',
    'ow.ly', 'goo.gl', 'short.io', 'short.cm', 'bl.ink', 'linktr.ee',
    'urlz.fr', 'shrtco.de', 'lnkd.in', 'hyperurl.co', 'gg.gg',
    'short.gy', 'dub.sh', 'chilp.it', 'u.to', 'u.nu', 'x.co',
    'reurl.cc', 't2m.io', 'kutt.it', 'cli.re',
    ...EMBED_SPOOF_SHORTENERS
  ]);

  const IP_LOGGER_DOMAINS = Object.freeze([
    'grabify.link', 'iplogger.org', 'iplogger.com', 'iplogger.ru',
    'iplogger.co', '2no.co', 'yip.su', 'blasze.tk', 'blasze.com',
    'ps3cfw.com', 'stopify.co', 'bmwforum.co', 'leancoding.co',
    'spottyfly.com', 'fortnight.space', 'fortnitechat.site',
    'joinmy.site', 'curiouscat.club', 'catsnthings.fun',
    'yourtube.site', 'lovebird.lpipe.com', 'maper.info',
    'ezstat.ru', 'wl.gl', 'ed.tc', 'bc.ax'
  ]);

  const FREE_HOSTING_ROOTS = Object.freeze([
    'vercel.app', 'netlify.app', 'pages.dev', 'github.io', 'gitlab.io',
    'web.app', 'firebaseapp.com', 'onrender.com', 'herokuapp.com',
    'replit.dev', 'repl.co', 'glitch.me', 'wixsite.com', 'weebly.com',
    'blogspot.com', 'wordpress.com', 'sites.google.com', 'carrd.co',
    '000webhostapp.com', 'ngrok-free.app', 'ngrok.io', 'trycloudflare.com',
    'workers.dev'
  ]);

  const TWO_PART_TLDS = new Set([
    'com.vn', 'net.vn', 'org.vn', 'edu.vn', 'gov.vn',
    'co.uk', 'org.uk', 'ac.uk', 'com.au', 'net.au',
    'co.jp', 'ne.jp', 'or.jp', 'co.kr', 'com.br',
    'com.mx', 'com.tw', 'com.hk', 'com.sg', 'com.my',
    'com.ph', 'co.id', 'co.th', 'com.tr', 'com.ua',
    'com.ru', 'com.cn', 'com.ar', 'com.co', 'com.pe',
    'com.py', 'com.ge', 'com.sb', 'com.so', 'com.ng',
    'com.pk', 'co.in', 'co.nz', 'co.za'
  ]);

  const CONFUSABLE_MAP = Object.freeze({
    '\u0430': 'a', '\u0410': 'a', '\u0432': 'b', '\u0412': 'b',
    '\u0441': 'c', '\u0421': 'c', '\u0435': 'e', '\u0415': 'e',
    '\u0451': 'e', '\u0401': 'e', '\u04bb': 'h', '\u043d': 'h', '\u041d': 'h',
    '\u0456': 'i', '\u0406': 'i', '\u0458': 'j', '\u0408': 'j',
    '\u043a': 'k', '\u041a': 'k', '\u043c': 'm', '\u041c': 'm',
    '\u043e': 'o', '\u041e': 'o', '\u0440': 'p', '\u0420': 'p',
    '\u0455': 's', '\u0405': 's', '\u0442': 't', '\u0422': 't',
    '\u0443': 'y', '\u0423': 'y', '\u0445': 'x', '\u0425': 'x',
    '\u0433': 'r', '\u0491': 'r', '\u04cf': 'l', '\u04c0': 'l',
    '\u03b1': 'a', '\u0391': 'a', '\u03b2': 'b', '\u0392': 'b',
    '\u03b5': 'e', '\u0395': 'e', '\u03b9': 'i', '\u0399': 'i',
    '\u03ba': 'k', '\u039a': 'k', '\u03bf': 'o', '\u039f': 'o',
    '\u03c1': 'p', '\u03a1': 'p', '\u03c4': 't', '\u03a4': 't',
    '\u03c5': 'u', '\u03a5': 'y', '\u03c7': 'x', '\u03a7': 'x',
    '\u03bd': 'v', '\u039d': 'n',
    '\u0131': 'i', '\u0261': 'g', '\u217c': 'l', '\u0142': 'l',
    '\u00f8': 'o', '\u00f3': 'o', '\u00f2': 'o', '\u00f4': 'o',
    '\u00f6': 'o', '\u00f5': 'o', '\u00e0': 'a', '\u00e1': 'a',
    '\u00e2': 'a', '\u00e4': 'a', '\u0159': 'r', '\u0155': 'r'
  });

  const VIP_LINK_CONTEXT_REGEX = /(server\s*vip|sv\s*vip|vip\s*server|private\s*server|link\s*sv|link\s*server|link\s*vip|s[aă]n\s*levi|leviathan|beast\s*hunter|bribe\s*spy|mirage\s*island|trial\s*v4|v[aà]o\s*sv|v[aà]o\s*server|join\s*sv|join\s*my\s*server|blox\s*fruit|add\s*friend\s*v[aà]o)/i;

  function pick(lang, viText, enText) {
    return lang === 'en' ? enText : viText;
  }

  // =========================================================================
  // RFC 3492 Punycode Decoder
  // =========================================================================
  function decodePunycodeLabel(input) {
    const base = 36, tMin = 1, tMax = 26, skew = 38, damp = 700;
    let n = 128, i = 0, bias = 72;
    const output = [];

    let basicEnd = input.lastIndexOf('-');
    if (basicEnd < 0) basicEnd = 0;

    for (let j = 0; j < basicEnd; j++) {
      const code = input.charCodeAt(j);
      if (code >= 0x80) return input;
      output.push(code);
    }

    let idx = basicEnd > 0 ? basicEnd + 1 : 0;
    while (idx < input.length) {
      const oldi = i;
      let w = 1;
      for (let k = base; ; k += base) {
        if (idx >= input.length) return input;
        const cp = input.charCodeAt(idx++);
        let digit;
        if (cp >= 48 && cp <= 57) digit = cp - 48 + 26;
        else if (cp >= 65 && cp <= 90) digit = cp - 65;
        else if (cp >= 97 && cp <= 122) digit = cp - 97;
        else return input;

        i += digit * w;
        const t = k <= bias ? tMin : (k >= bias + tMax ? tMax : k - bias);
        if (digit < t) break;
        w *= (base - t);
      }

      const outLen = output.length + 1;
      let delta = oldi === 0 ? Math.floor(i / damp) : (i - oldi) >> 1;
      delta += Math.floor(delta / outLen);
      let k = 0;
      while (delta > ((base - tMin) * tMax) >> 1) {
        delta = Math.floor(delta / (base - tMin));
        k += base;
      }
      bias = Math.floor(k + ((base - tMin + 1) * delta) / (delta + skew));

      n += Math.floor(i / outLen);
      i %= outLen;
      output.splice(i, 0, n);
      i++;
    }

    try {
      return String.fromCodePoint(...output);
    } catch (_) {
      return input;
    }
  }

  function decodeHostnamePunycode(hostname) {
    if (!hostname) return { decoded: '', hasPunycode: false };
    let hasPunycode = false;
    const decoded = hostname
      .toLowerCase()
      .split('.')
      .map((label) => {
        if (label.startsWith('xn--')) {
          hasPunycode = true;
          return decodePunycodeLabel(label.slice(4));
        }
        return label;
      })
      .join('.');
    return { decoded, hasPunycode };
  }

  // =========================================================================
  // String & Domain Utilities
  // =========================================================================
  function toConfusableSkeleton(str) {
    let out = '';
    for (const ch of String(str || '').toLowerCase()) {
      out += CONFUSABLE_MAP[ch] || ch;
    }
    return out
      .replace(/0/g, 'o')
      .replace(/1/g, 'l')
      .replace(/3/g, 'e')
      .replace(/4/g, 'a')
      .replace(/5/g, 's')
      .replace(/vv/g, 'w')
      .replace(/rn/g, 'm');
  }

  // Optimal String Alignment (Damerau-Levenshtein) distance
  function levenshtein(a, b) {
    if (a === b) return 0;
    const m = a.length;
    const n = b.length;
    if (!m) return n;
    if (!n) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let best = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          best = Math.min(best, dp[i - 2][j - 2] + 1);
        }
        dp[i][j] = best;
      }
    }
    return dp[m][n];
  }

  function hostMatchesRoot(hostname, rootDomain) {
    const h = String(hostname || '').toLowerCase().replace(/\.$/, '');
    const r = String(rootDomain || '').toLowerCase().replace(/\.$/, '');
    if (!h || !r) return false;
    return h === r || h.endsWith('.' + r);
  }

  function hostMatchesAny(hostname, rootList) {
    if (!rootList) return false;
    for (const r of rootList) {
      if (hostMatchesRoot(hostname, r)) return true;
    }
    return false;
  }

  function hostInSet(hostname, domainSet) {
    if (!hostname || !domainSet) return false;
    const clean = hostname.toLowerCase().replace(/\.$/, '');
    if (domainSet instanceof Set) {
      if (domainSet.size === 0) return false;
      if (domainSet.has(clean)) return true;
      const parts = clean.split('.');
      for (let i = 1; i <= parts.length - 2; i++) {
        if (domainSet.has(parts.slice(i).join('.'))) return true;
      }
      return false;
    }
    if (Array.isArray(domainSet)) {
      return hostMatchesAny(clean, domainSet);
    }
    return false;
  }

  function getRegistrableDomain(hostname) {
    const clean = String(hostname || '').toLowerCase().replace(/\.$/, '');
    const parts = clean.split('.').filter(Boolean);
    if (parts.length <= 2) return clean;
    const lastTwo = parts.slice(-2).join('.');
    if (TWO_PART_TLDS.has(lastTwo) && parts.length >= 3) {
      return parts.slice(-3).join('.');
    }
    return lastTwo;
  }

  function isIPv4OrIPv6(hostname) {
    return /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname) || hostname.includes(':');
  }

  function isLocalOrSafeInternal(hostname) {
    const h = String(hostname || '').toLowerCase();
    return h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
  }

  function normalizeInputUrl(raw) {
    if (!raw || typeof raw !== 'string') return '';
    let trimmed = raw.trim();
    if (trimmed.startsWith('<') && trimmed.endsWith('>')) {
      trimmed = trimmed.slice(1, -1).trim();
    }
    if (/^(javascript|data|vbscript):/i.test(trimmed)) {
      return trimmed;
    }
    const embeddedUrlMatch = trimmed.match(/https?:\/\/[^\s<>]+/i);
    if (embeddedUrlMatch) {
      return embeddedUrlMatch[0].replace(/[),.;]+$/, '');
    }
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
      const bareMatch = trimmed.match(/^([^\s/]+\.[^\s/]+(?:\/[^\s]*)?)/);
      if (bareMatch) {
        return 'https://' + bareMatch[1];
      }
    }
    return trimmed;
  }

  function defangUrl(url) {
    const str = String(url || '').trim();
    if (!str) return '';
    try {
      const parsed = new URL(normalizeInputUrl(str));
      const safeProto = parsed.protocol.replace(/^http/i, 'hxxp');
      const safeHost = parsed.hostname.replace(/\./g, '[.]');
      return `${safeProto}//${safeHost}${parsed.pathname}${parsed.search}`;
    } catch (_) {
      return str.replace(/^http/i, 'hxxp').replace(/\./g, '[.]');
    }
  }

  // =========================================================================
  // Brand Impersonation & Official URL Inspection
  // =========================================================================
  function detectRobloxImpersonation(hostname, decodedHostname, lang = 'vi') {
    const findings = [];
    const hLower = hostname.toLowerCase();
    const dLower = decodedHostname.toLowerCase();

    if (hLower.includes('roblox') || dLower.includes('roblox')) {
      if (/\broblox\.com\./i.test(hLower) || /\broblox\.com\./i.test(dLower)) {
        findings.push({
          code: 'SUBDOMAIN_SPOOF',
          severity: 'critical',
          message: pick(
            lang,
            'Chiêu giả mạo tên miền phụ: nhét "roblox.com." ở đầu nhưng tên miền gốc là trang lừa đảo.',
            'Subdomain spoof: puts "roblox.com." in front, while the actual root domain is a phishing site.'
          )
        });
      } else {
        findings.push({
          code: 'BRAND_IMPERSONATION',
          severity: 'critical',
          message: pick(
            lang,
            `Tên miền "${decodedHostname}" chứa chữ "roblox" nhưng không phải trang chính chủ roblox.com.`,
            `Domain "${decodedHostname}" contains "roblox" but is NOT the official roblox.com website.`
          )
        });
      }
      return findings;
    }

    const fullSkeleton = toConfusableSkeleton(dLower);
    const compactSkeleton = fullSkeleton.replace(/[-_]/g, '');
    if (compactSkeleton.includes('roblox')) {
      const hasNonAscii = /[^\x00-\x7F]/.test(dLower);
      findings.push({
        code: hasNonAscii ? 'IDN_HOMOGRAPH' : 'TYPOSQUAT_CHAR_SWAP',
        severity: 'critical',
        message: hasNonAscii
          ? pick(
              lang,
              `Tấn công ký tự giả mạo (IDN Homograph): tên miền dùng ký tự Unicode giống chữ Latin để giả "roblox" (${hostname}).`,
              `IDN Homograph attack: uses lookalike Unicode characters to visually mimic "roblox" (${hostname}).`
            )
          : pick(
              lang,
              'Chiêu đổi ký tự giống nhau (số 0 thay o, số 1 thay l, thêm dấu gạch) để giả mạo "roblox".',
              'Character-swap typosquatting (e.g. 0 for o, 1 for l, extra hyphens) imitating "roblox".'
            )
      });
      return findings;
    }

    const labels = dLower.split('.').filter(Boolean);
    for (const rawLabel of labels) {
      const skeletonLabel = toConfusableSkeleton(rawLabel).replace(/[-_]/g, '');
      const parts = [skeletonLabel, ...toConfusableSkeleton(rawLabel).split(/[-_]+/)].filter(Boolean);

      for (const part of parts) {
        if (part.length < 4 || part.length > 12) continue;
        if (part === 'block' || part === 'blocks' || part === 'blogs' || part === 'blog' || part === 'colors' || part === 'robots') {
          continue;
        }
        if (part === 'robiox' || part === 'robllox' || part === 'robloxx' || part === 'rooblox') {
          findings.push({
            code: 'LOOKALIKE_DOMAIN',
            severity: 'critical',
            message: pick(
              lang,
              `Tên miền "${rawLabel}" giả mạo cực giống "roblox" (đổi chữ I hoa thành l thường hoặc lặp ký tự).`,
              `Domain "${rawLabel}" closely mimics "roblox" (capital I masquerading as lowercase l or doubled letters).`
            )
          });
          return findings;
        }
        const dist = levenshtein(part, 'roblox');
        if (dist <= 1 && part.length >= 5) {
          findings.push({
            code: 'TYPOSQUAT_DOMAIN',
            severity: 'critical',
            message: pick(
              lang,
              `Tên miền "${rawLabel}" chỉ lệch 1 ký tự so với "roblox" — dấu hiệu điển hình của web câu acc.`,
              `Domain "${rawLabel}" is 1 edit away from "roblox" — a classic account-stealing typosquat.`
            )
          });
          return findings;
        }
      }
    }

    const hasRobloxKeyword = /(rblx|robux|bloxfruit|blox-fruit|privateserver|servervip|leviathan)/i.test(fullSkeleton);
    const hasBaitKeyword = /(vip|server|share|join|login|free|gift|private|game|code|claim|profile|event|levi|ps\b)/i.test(fullSkeleton);
    if (hasRobloxKeyword && hasBaitKeyword) {
      findings.push({
        code: 'SUSPICIOUS_ROBLOX_BRAND_DOMAIN',
        severity: 'critical',
        message: pick(
          lang,
          `Tên miền "${decodedHostname}" chứa từ khóa Roblox/Blox Fruits kết hợp từ khóa Server VIP/Đăng nhập nhưng không thuộc roblox.com.`,
          `Domain "${decodedHostname}" mixes Roblox/Blox Fruits terms with VIP server or login bait outside roblox.com.`
        )
      });
      return findings;
    }

    const shorthandBaitRegex = /(^|[.-])(blox[-_]?ps|blox[-_]?vip|blox[-_]?server|blox[-_]?share|blox[-_]?join|blox[-_]?priv|blox[-_]?profile|blox[-_]?login|rblx[-_]?ps|rblx[-_]?vip|rblx[-_]?share|rblx[-_]?server|rblx[-_]?join|rblx[-_]?login|rblx[-_]?profile|roblox[-_]?verify|bloxlink[-_]?verify|rover[-_]?verify)(\d*([.-]|$))/i;
    if (shorthandBaitRegex.test(fullSkeleton)) {
      findings.push({
        code: 'SHORTHAND_BLOX_VIP_DOMAIN',
        severity: 'critical',
        message: pick(
          lang,
          `Tên miền "${decodedHostname}" dùng cụm viết tắt giả mạo Server VIP / xác minh Roblox (kiểu bl0xps, bloxvip, rblxps, verify).`,
          `Domain "${decodedHostname}" uses shorthand Roblox VIP or fake verification bait (such as bl0xps, bloxvip, rblxps, verify).`
        )
      });
    }

    return findings;
  }

  function inspectOfficialRobloxUrl(urlObj, lang = 'vi') {
    const pathname = urlObj.pathname || '/';
    const params = urlObj.searchParams;

    if (/^\/share(-links)?\/?$/i.test(pathname) && params.has('code')) {
      const code = (params.get('code') || '').trim();
      const type = (params.get('type') || 'Server').trim();
      const validCode = /^[a-zA-Z0-9_-]{8,128}$/.test(code);
      const validType = /^(Server|ExperienceDetails|Profile)$/i.test(type);
      const safeJoinUrl = validCode
        ? `https://www.roblox.com/share?code=${encodeURIComponent(code)}&type=${encodeURIComponent(type)}`
        : urlObj.href;
      const appLaunchUrl = validCode && validType
        ? `roblox://navigation/share_links?code=${encodeURIComponent(code)}&type=${encodeURIComponent(type)}`
        : null;

      return {
        category: type.toLowerCase() === 'server'
          ? pick(lang, 'Link Server VIP (Share Code)', 'VIP Server Share Link')
          : pick(lang, `Link chia sẻ Roblox (${type})`, `Roblox Share Link (${type})`),
        placeId: null,
        placeName: null,
        serverCode: validCode ? code : null,
        safeJoinUrl,
        appLaunchUrl,
        isPrivateServer: type.toLowerCase() === 'server',
        isBloxFruits: false
      };
    }

    const gameMatch = pathname.match(/^\/games\/(\d+)(?:\/([^/]*))?/i);
    if (gameMatch) {
      const placeId = gameMatch[1];
      const placeMeta = BLOX_FRUITS_PLACES[placeId];
      const placeName = placeMeta
        ? (lang === 'en' ? placeMeta.en : placeMeta.vi)
        : pick(lang, `Trải nghiệm Roblox (Place ID: ${placeId})`, `Roblox Experience (Place ID: ${placeId})`);
      const psCode = params.get('privateServerLinkCode') || params.get('linkCode');
      const cleanPsCode = psCode ? psCode.trim() : null;
      const validPsCode = Boolean(cleanPsCode && /^[a-zA-Z0-9_-]{4,128}$/.test(cleanPsCode));
      const safeJoinUrl = validPsCode
        ? `https://www.roblox.com/games/${placeId}?privateServerLinkCode=${encodeURIComponent(cleanPsCode)}`
        : `https://www.roblox.com/games/${placeId}`;
      const appLaunchUrl = validPsCode
        ? `roblox://experiences/start?placeId=${placeId}&linkCode=${encodeURIComponent(cleanPsCode)}`
        : `roblox://experiences/start?placeId=${placeId}`;

      return {
        category: validPsCode
          ? pick(lang, 'Link Server VIP chính chủ', 'Official VIP Server Link')
          : pick(lang, 'Link game Roblox chính chủ', 'Official Roblox Experience Link'),
        placeId,
        placeName,
        serverCode: validPsCode ? cleanPsCode : null,
        safeJoinUrl,
        appLaunchUrl,
        isPrivateServer: validPsCode,
        isBloxFruits: Boolean(placeMeta)
      };
    }

    const userMatch = pathname.match(/^\/users\/(\d+)\/profile\/?$/i);
    if (userMatch) {
      const userId = userMatch[1];
      return {
        category: pick(lang, 'Trang cá nhân (Profile) Roblox', 'Official Roblox User Profile'),
        userId,
        safeJoinUrl: `https://www.roblox.com/users/${userId}/profile`,
        appLaunchUrl: null,
        isPrivateServer: false,
        isBloxFruits: false
      };
    }

    const groupMatch = pathname.match(/^\/(groups|communities)\/(\d+)/i);
    if (groupMatch) {
      return {
        category: pick(lang, 'Nhóm / Cộng đồng Roblox', 'Official Roblox Community'),
        safeJoinUrl: urlObj.href,
        appLaunchUrl: null,
        isPrivateServer: false,
        isBloxFruits: false
      };
    }

    return {
      category: pick(lang, 'Trang chính chủ Roblox', 'Official Roblox Page'),
      safeJoinUrl: urlObj.href,
      appLaunchUrl: null,
      isPrivateServer: false,
      isBloxFruits: false
    };
  }

  function detectMarkdownSpoof(visibleText, realHostname, decodedRealHostname, lang = 'vi') {
    const text = String(visibleText || '').trim();
    if (!text) return null;

    const urlLikeMatch = text.match(/(?:https?:\/\/)?((?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,})(?:\/[^\s]*)?/i);
    if (!urlLikeMatch) return null;

    const displayedHostRaw = urlLikeMatch[1].toLowerCase();
    if (/\.(png|jpg|jpeg|gif|webp|mp4|mkv|pdf|zip|txt|json)$/i.test(displayedHostRaw)) {
      return null;
    }

    const displayedRoot = getRegistrableDomain(displayedHostRaw);
    const realRoot = getRegistrableDomain(realHostname);

    if (displayedRoot !== realRoot) {
      const pretendedRoblox = hostMatchesAny(displayedHostRaw, OFFICIAL_ROBLOX_ROOTS) ||
        toConfusableSkeleton(displayedHostRaw).includes('roblox');

      return {
        code: 'MARKDOWN_SPOOF',
        severity: 'critical',
        message: pretendedRoblox
          ? pick(
              lang,
              `Link hiển thị giả là "${displayedHostRaw}" nhưng bấm vào sẽ đưa tới "${decodedRealHostname}" — thủ đoạn che link Markdown trên Discord.`,
              `Displayed text pretends to be "${displayedHostRaw}", but clicking actually goes to "${decodedRealHostname}" — Discord Markdown link spoofing.`
            )
          : pick(
              lang,
              `Link hiển thị "${displayedHostRaw}" nhưng thực chất dẫn tới tên miền khác ("${decodedRealHostname}").`,
              `Displayed link says "${displayedHostRaw}" but actually redirects to "${decodedRealHostname}".`
            )
      };
    }

    return null;
  }

  // =========================================================================
  // Main URL Analyzer
  // =========================================================================
  function analyzeUrl(rawUrl, options = {}) {
    const lang = options.lang === 'en' ? 'en' : 'vi';

    let effectiveRawUrl = rawUrl;
    let effectiveVisibleText = options.visibleText || '';
    if (typeof rawUrl === 'string') {
      const mdLinkMatch = rawUrl.match(/\[([^\]]+)\]\(\s*<?([^)\s>]+)>?\s*\)/);
      if (mdLinkMatch) {
        if (!effectiveVisibleText) effectiveVisibleText = mdLinkMatch[1].trim();
        effectiveRawUrl = mdLinkMatch[2].trim();
      }
    }

    const normalized = normalizeInputUrl(effectiveRawUrl);
    const reasons = [];
    const customBlacklist = Array.isArray(options.customBlacklist) ? options.customBlacklist : [];
    const customWhitelist = Array.isArray(options.customWhitelist) ? options.customWhitelist : [];
    const communityBlacklist = options.communityBlacklist || null;

    const baseResult = {
      input: rawUrl || '',
      normalizedUrl: normalized,
      risk: RISK.NEUTRAL,
      score: 0,
      title: pick(lang, 'Liên kết bình thường', 'Standard external link'),
      hostname: '',
      decodedHostname: '',
      registrableDomain: '',
      hasPunycode: false,
      isOfficialRoblox: false,
      isShortener: false,
      isIpLogger: false,
      isMarkdownSpoof: false,
      isCommunityBlacklisted: false,
      robloxInfo: null,
      reasons
    };

    if (!normalized) {
      return { ...baseResult, title: pick(lang, 'Không có liên kết hợp lệ', 'No valid link found') };
    }

    if (/^javascript:/i.test(normalized)) {
      reasons.push({
        code: 'JAVASCRIPT_BOOKMARKLET',
        severity: 'critical',
        message: pick(
          lang,
          'Liên kết chạy mã JavaScript (Bookmarklet) — chiêu phổ biến để đánh cắp cookie .ROBLOSECURITY.',
          'JavaScript bookmarklet payload — commonly used to steal your .ROBLOSECURITY session cookie.'
        )
      });
      return {
        ...baseResult,
        risk: RISK.DANGER,
        score: 100,
        title: pick(lang, 'Mã độc đánh cắp Cookie (JavaScript)', 'Cookie-stealing JavaScript link')
      };
    }

    if (/^data:text\/html/i.test(normalized)) {
      reasons.push({
        code: 'DATA_HTML_URI',
        severity: 'critical',
        message: pick(
          lang,
          'Liên kết dạng data:text/html thường dùng để dựng trang đăng nhập giả mạo ngay trong trình duyệt.',
          'Embedded data:text/html link often used to render fake Roblox login pages directly in the browser.'
        )
      });
      return {
        ...baseResult,
        risk: RISK.DANGER,
        score: 100,
        title: pick(lang, 'Trang HTML ẩn đáng ngờ (Data URI)', 'Embedded HTML phishing link (Data URI)')
      };
    }

    let urlObj;
    try {
      urlObj = new URL(normalized);
    } catch (_) {
      return { ...baseResult, title: pick(lang, 'Định dạng URL không hợp lệ', 'Invalid URL format') };
    }

    if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') {
      return baseResult;
    }

    const hostname = urlObj.hostname.toLowerCase();
    const { decoded: decodedHostname, hasPunycode } = decodeHostnamePunycode(hostname);
    const registrableDomain = getRegistrableDomain(hostname);

    baseResult.hostname = hostname;
    baseResult.decodedHostname = decodedHostname;
    baseResult.registrableDomain = registrableDomain;
    baseResult.hasPunycode = hasPunycode;

    if (customWhitelist.length && hostMatchesAny(hostname, customWhitelist)) {
      reasons.push({
        code: 'CUSTOM_WHITELIST',
        severity: 'info',
        message: pick(lang, 'Tên miền nằm trong danh sách tin cậy cá nhân.', 'Domain is in your personal trusted whitelist.')
      });
      return {
        ...baseResult,
        risk: RISK.SAFE,
        score: 0,
        title: pick(lang, 'An toàn (danh sách tin cậy cá nhân)', 'Trusted domain (personal whitelist)')
      };
    }

    if (customBlacklist.length && hostMatchesAny(hostname, customBlacklist)) {
      reasons.push({
        code: 'CUSTOM_BLACKLIST',
        severity: 'critical',
        message: pick(lang, 'Tên miền nằm trong danh sách chặn cá nhân do bạn thêm.', 'Domain is in your personal blacklist.')
      });
      return {
        ...baseResult,
        risk: RISK.DANGER,
        score: 100,
        title: pick(lang, 'Tên miền nằm trong danh sách chặn cá nhân', 'Blocked by your personal blacklist')
      };
    }

    if (urlObj.username || urlObj.password) {
      const userInfo = `${urlObj.username}${urlObj.password ? ':' + urlObj.password : ''}`;
      reasons.push({
        code: 'USERINFO_AT_SPOOF',
        severity: 'critical',
        message: pick(
          lang,
          `Chiêu lừa dấu "@": trình duyệt sẽ bỏ qua "${userInfo}@" và đưa bạn đến tên miền thật "${hostname}".`,
          `URL "@" spoof: browsers ignore "${userInfo}@" and send you to the real host "${hostname}".`
        )
      });
      return {
        ...baseResult,
        risk: RISK.DANGER,
        score: 100,
        title: pick(lang, 'Link đánh lừa bằng ký tự "@"', 'URL "@" credential-spoof trick')
      };
    }

    if (effectiveVisibleText) {
      const spoofInfo = detectMarkdownSpoof(effectiveVisibleText, hostname, decodedHostname, lang);
      if (spoofInfo) {
        baseResult.isMarkdownSpoof = true;
        reasons.push(spoofInfo);
      }
    }

    if (hostMatchesAny(hostname, OFFICIAL_ROBLOX_ROOTS)) {
      baseResult.isOfficialRoblox = true;
      baseResult.robloxInfo = inspectOfficialRobloxUrl(urlObj, lang);

      if (baseResult.isMarkdownSpoof) {
        return {
          ...baseResult,
          risk: RISK.WARNING,
          score: 55,
          title: pick(lang, 'Chữ hiển thị khác với liên kết đích', 'Displayed text differs from destination URL')
        };
      }

      if (urlObj.protocol === 'http:') {
        reasons.push({
          code: 'INSECURE_HTTP',
          severity: 'warning',
          message: pick(
            lang,
            'Liên kết dùng HTTP chưa mã hóa; nên mở qua nút an toàn (HTTPS).',
            'Uses unencrypted HTTP; open with the verified HTTPS link instead.'
          )
        });
      }

      const info = baseResult.robloxInfo;
      reasons.push({
        code: 'OFFICIAL_ROBLOX',
        severity: 'safe',
        message: info.placeName
          ? pick(lang, `Đúng tên miền chính chủ ${hostname} (${info.placeName}).`, `Verified official domain ${hostname} (${info.placeName}).`)
          : pick(lang, `Đúng tên miền chính chủ ${hostname} (${info.category}).`, `Verified official domain ${hostname} (${info.category}).`)
      });

      return {
        ...baseResult,
        risk: RISK.SAFE,
        score: 0,
        title: info.isPrivateServer
          ? (info.isBloxFruits
              ? pick(lang, 'Server VIP Blox Fruits chính chủ', 'Official Blox Fruits VIP Server')
              : pick(lang, 'Link Server VIP Roblox chính chủ', 'Official Roblox VIP Server Link'))
          : pick(lang, 'Liên kết chính chủ Roblox', 'Official Roblox Link')
      };
    }

    if (baseResult.isMarkdownSpoof) {
      return {
        ...baseResult,
        risk: RISK.DANGER,
        score: 100,
        title: pick(lang, 'Che giấu link giả bằng Markdown trên Discord', 'Hidden fake link via Discord Markdown')
      };
    }

    const isTrustedGeneral = hostMatchesAny(hostname, TRUSTED_GENERAL_ROOTS);
    const isLocal = isLocalOrSafeInternal(hostname);

    if (!isTrustedGeneral && !isLocal && communityBlacklist && hostInSet(hostname, communityBlacklist)) {
      baseResult.isCommunityBlacklisted = true;
      reasons.push({
        code: 'COMMUNITY_BLACKLIST',
        severity: 'critical',
        message: pick(
          lang,
          `Tên miền "${decodedHostname}" nằm trong danh sách lừa đảo do cộng đồng Discord/Roblox báo cáo.`,
          `Domain "${decodedHostname}" is listed in the community Discord/Roblox scam blacklist.`
        )
      });
      return {
        ...baseResult,
        risk: RISK.DANGER,
        score: 100,
        title: pick(lang, 'Tên miền nằm trong danh sách đen cộng đồng', 'Listed in community scam blacklist')
      };
    }

    if (hostMatchesAny(hostname, IP_LOGGER_DOMAINS)) {
      baseResult.isIpLogger = true;
      reasons.push({
        code: 'IP_LOGGER',
        severity: 'critical',
        message: pick(
          lang,
          `Tên miền "${hostname}" là công cụ thu thập địa chỉ IP (IP Logger), thường dùng để dò vị trí hoặc chuyển hướng sang web câu acc.`,
          `Domain "${hostname}" is a known IP Logger used to capture IP addresses or redirect to phishing pages.`
        )
      });
      return {
        ...baseResult,
        risk: RISK.DANGER,
        score: 100,
        title: pick(lang, 'Link theo dõi địa chỉ IP (IP Logger)', 'IP tracking link (IP Logger)')
      };
    }

    const isShortener = hostMatchesAny(hostname, SHORTENER_DOMAINS);
    if (isShortener) {
      baseResult.isShortener = true;
    }

    if (!isTrustedGeneral && !isLocal) {
      const impersonationFindings = detectRobloxImpersonation(hostname, decodedHostname, lang);
      if (impersonationFindings.length > 0) {
        reasons.push(...impersonationFindings);
        if (isShortener) {
          reasons.push({
            code: 'BRANDED_SCAM_SHORTENER',
            severity: 'critical',
            message: pick(
              lang,
              `Link lợi dụng dịch vụ rút gọn (${registrableDomain}) kèm tên miền phụ giả mạo Roblox/Server VIP để che trang câu acc và làm giả khung preview trên Discord.`,
              `Abuses URL shortener (${registrableDomain}) with a fake Roblox/VIP subdomain to spoof Discord embeds and hide a phishing page.`
            )
          });
        }
        return {
          ...baseResult,
          risk: RISK.DANGER,
          score: 100,
          title: isShortener
            ? pick(lang, 'Link rút gọn giả mạo Server VIP Roblox', 'Fake Roblox VIP Server shortener')
            : pick(lang, 'Link Server VIP / Roblox giả mạo', 'Fake Roblox / VIP Server link')
        };
      }
    }

    if (isShortener) {
      const isEmbedSpoofer = hostMatchesAny(hostname, EMBED_SPOOF_SHORTENERS);
      reasons.push({
        code: isEmbedSpoofer ? 'EMBED_SPOOF_SHORTENER' : 'URL_SHORTENER',
        severity: 'warning',
        message: isEmbedSpoofer
          ? pick(
              lang,
              `Link rút gọn hệ PicSee (${hostname}) rất hay bị lợi dụng để làm giả khung preview Blox Fruits trên Discord và giấu web câu acc.`,
              `PicSee shortener (${hostname}) is frequently abused to spoof Blox Fruits embeds on Discord and disguise phishing sites.`
            )
          : pick(
              lang,
              `Link rút gọn (${hostname}) che giấu trang đích thật. Scammer thường dùng để giấu web Roblox giả.`,
              `Shortened link (${hostname}) hides its true destination. Scammers often use shorteners to conceal fake Roblox sites.`
            )
      });
      const hasVipContext = Boolean(options.surroundingText && VIP_LINK_CONTEXT_REGEX.test(options.surroundingText));
      if (hasVipContext) {
        reasons.push({
          code: 'SHORTENER_IN_VIP_CONTEXT',
          severity: 'warning',
          message: pick(
            lang,
            'Link rút gọn xuất hiện trong lời mời Server VIP / Săn Levi.',
            'Shortened link appears inside a VIP Server / Leviathan hunt invite.'
          )
        });
      }
      return {
        ...baseResult,
        risk: RISK.WARNING,
        score: (hasVipContext || isEmbedSpoofer) ? 85 : 60,
        title: isEmbedSpoofer
          ? pick(lang, 'Link rút gọn hay dùng để làm giả preview Blox Fruits', 'Shortener often used to spoof Blox Fruits previews')
          : pick(lang, 'Link rút gọn che giấu trang đích', 'Shortened link hiding destination')
      };
    }

    if (!isTrustedGeneral && !isLocal) {
      const fullPath = `${urlObj.pathname}${urlObj.search}`;
      const params = urlObj.searchParams;

      if (params.has('privateServerLinkCode') || /privateServerLinkCode=/i.test(fullPath)) {
        reasons.push({
          code: 'FAKE_PRIVATE_SERVER_PARAM',
          severity: 'critical',
          message: pick(
            lang,
            `Link chứa tham số "privateServerLinkCode" của Roblox nhưng nằm trên tên miền lạ "${decodedHostname}".`,
            `Contains Roblox's "privateServerLinkCode" parameter on an unofficial domain "${decodedHostname}".`
          )
        });
      }

      if (/^\/share(-links)?\/?$/i.test(urlObj.pathname) && params.has('code') && /server|experience|profile/i.test(params.get('type') || '')) {
        reasons.push({
          code: 'FAKE_SHARE_SERVER_PATH',
          severity: 'critical',
          message: pick(
            lang,
            `Cấu trúc "${urlObj.pathname}?code=...&type=${params.get('type')}" giả mạo link Server VIP Roblox trên tên miền lạ "${decodedHostname}".`,
            `Path "${urlObj.pathname}?code=...&type=${params.get('type')}" spoofs a Roblox VIP Server share link on "${decodedHostname}".`
          )
        });
      }

      const bloxPlaceMatch = urlObj.pathname.match(/\/games\/(2753915549|4442272183|7449423635)(\/|$)/i);
      if (bloxPlaceMatch) {
        reasons.push({
          code: 'FAKE_BLOX_FRUITS_PATH',
          severity: 'critical',
          message: pick(
            lang,
            `Link giả mạo đường dẫn game Blox Fruits (/games/${bloxPlaceMatch[1]}) trên tên miền lạ "${decodedHostname}".`,
            `Spoofs Blox Fruits game path (/games/${bloxPlaceMatch[1]}) on unofficial domain "${decodedHostname}".`
          )
        });
      }

      if (/^\/users\/\d+\/profile\/?$/i.test(urlObj.pathname)) {
        reasons.push({
          code: 'FAKE_ROBLOX_PROFILE_PATH',
          severity: 'critical',
          message: pick(
            lang,
            `Link giả mạo trang Profile Roblox (/users/.../profile) trên tên miền lạ "${decodedHostname}".`,
            `Spoofs a Roblox profile path (/users/.../profile) on unofficial domain "${decodedHostname}".`
          )
        });
      }

      const isFreeHost = hostMatchesAny(hostname, FREE_HOSTING_ROOTS);
      if (isFreeHost && /(roblox|blox-?fruit|private.?server|robux|leviathan)/i.test(`${decodedHostname}${fullPath}`)) {
        reasons.push({
          code: 'FREE_HOST_ROBLOX_CLONE',
          severity: 'critical',
          message: pick(
            lang,
            `Trang dùng host miễn phí (${registrableDomain}) nhưng có nội dung giả danh Roblox/Blox Fruits.`,
            `Hosted on free static platform (${registrableDomain}) with Roblox/Blox Fruits impersonation.`
          )
        });
      }

      if (isIPv4OrIPv6(hostname) && /(roblox|games|share|privateServer|login|blox)/i.test(fullPath)) {
        reasons.push({
          code: 'RAW_IP_PHISHING',
          severity: 'critical',
          message: pick(
            lang,
            `Liên kết trỏ thẳng đến địa chỉ IP (${hostname}) kèm đường dẫn giống Roblox.`,
            `Points directly to a raw IP address (${hostname}) with a Roblox-like path.`
          )
        });
      }
    }

    if (reasons.some((r) => r.severity === 'critical')) {
      return {
        ...baseResult,
        risk: RISK.DANGER,
        score: 100,
        title: pick(lang, 'Link Server VIP / Roblox giả mạo', 'Fake Roblox / VIP Server link')
      };
    }

    if (!isTrustedGeneral && !isLocal && options.surroundingText && VIP_LINK_CONTEXT_REGEX.test(options.surroundingText)) {
      reasons.push({
        code: 'NON_ROBLOX_LINK_IN_VIP_MESSAGE',
        severity: 'warning',
        message: pick(
          lang,
          `Link nằm trong lời mời vào Server VIP / Săn Levi nhưng trỏ tới "${decodedHostname}" (không phải roblox.com). Không đăng nhập acc Roblox ở trang này.`,
          `Link sits inside a VIP Server / Leviathan invite but points to "${decodedHostname}" (not roblox.com). Never log into Roblox there.`
        )
      });
      return {
        ...baseResult,
        risk: RISK.WARNING,
        score: 75,
        title: pick(lang, 'Link không phải roblox.com trong lời mời Server VIP', 'Non-Roblox link inside VIP Server invite')
      };
    }

    return baseResult;
  }

  function buildSafeUserSearchUrl(username) {
    const clean = String(username || '').trim().replace(/^@/, '');
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(clean)) return null;
    return `https://www.roblox.com/search/users?keyword=${encodeURIComponent(clean)}`;
  }

  function evaluateDomCloneSignals(signals) {
    const {
      hostname = '',
      title = '',
      hasPasswordInput = false,
      hasUsernameInput = false,
      bodyTextSample = '',
      referencesRbxCdn = false,
      faviconMentionsRoblox = false,
      allowLocalDemo = false,
      lang = 'vi'
    } = signals || {};

    if (!hostname) return { isClone: false, score: 0, reasons: [] };
    if (hostMatchesAny(hostname, OFFICIAL_ROBLOX_ROOTS)) return { isClone: false, score: 0, reasons: [] };
    if (hostMatchesAny(hostname, TRUSTED_GENERAL_ROOTS)) return { isClone: false, score: 0, reasons: [] };
    if (!allowLocalDemo && isLocalOrSafeInternal(hostname)) return { isClone: false, score: 0, reasons: [] };

    let score = 0;
    const reasons = [];
    const titleLower = String(title).toLowerCase();
    const textLower = String(bodyTextSample).toLowerCase();

    const mentionsRobloxTitle = /(roblox|blox\s*fruits?|private\s*server|vip\s*server)/i.test(titleLower);
    const mentionsRobloxLoginText = /(log\s*in\s*to\s*roblox|đăng\s*nhập\s*roblox|username\/email\/phone|join\s*private\s*server|continue\s*in\s*app|launching\s*roblox|server\s*vip\s*blox)/i.test(textLower);
    const mentionsRobloxBrand = /\broblox\b/i.test(textLower) || mentionsRobloxTitle;

    if (mentionsRobloxTitle) {
      score += 30;
      reasons.push(pick(lang, 'Tiêu đề trang web giả danh Roblox / Server VIP.', 'Page title impersonates Roblox or a VIP Server.'));
    }
    if (mentionsRobloxLoginText) {
      score += 35;
      reasons.push(pick(lang, 'Nội dung trang có cụm từ đăng nhập Roblox / vào Private Server giả mạo.', 'Page text mimics Roblox login or Private Server join prompts.'));
    }
    if (referencesRbxCdn || faviconMentionsRoblox) {
      score += 25;
      reasons.push(pick(lang, 'Trang nhúng hình ảnh hoặc biểu tượng từ máy chủ Roblox (rbxcdn) dù không phải roblox.com.', 'Embeds Roblox CDN images or icons while hosted outside roblox.com.'));
    }
    if (hasPasswordInput && mentionsRobloxBrand) {
      score += 45;
      reasons.push(pick(lang, 'Trang lạ nhưng có ô nhập mật khẩu kèm thương hiệu Roblox — dấu hiệu đặc trưng của web câu acc.', 'Requests a password alongside Roblox branding on an untrusted domain — classic credential phishing.'));
    } else if (hasUsernameInput && hasPasswordInput && score >= 30) {
      score += 35;
      reasons.push(pick(lang, 'Trang có biểu mẫu yêu cầu nhập tài khoản và mật khẩu giả mạo.', 'Contains a suspicious username and password login form.'));
    }

    return {
      isClone: score >= 70,
      score: Math.min(score, 100),
      reasons
    };
  }

  const api = {
    RISK,
    BLOX_FRUITS_PLACES,
    OFFICIAL_ROBLOX_ROOTS,
    TRUSTED_GENERAL_ROOTS,
    SHORTENER_DOMAINS,
    IP_LOGGER_DOMAINS,
    FREE_HOSTING_ROOTS,
    decodePunycodeLabel,
    decodeHostnamePunycode,
    toConfusableSkeleton,
    levenshtein,
    getRegistrableDomain,
    hostMatchesRoot,
    hostMatchesAny,
    hostInSet,
    isLocalOrSafeInternal,
    normalizeInputUrl,
    defangUrl,
    detectRobloxImpersonation,
    detectMarkdownSpoof,
    analyzeUrl,
    buildSafeUserSearchUrl,
    evaluateDomCloneSignals
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.BloxSafeDetector = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
