/**
 * BloxSafe Guard — Content Script (Layer 1 + Layer 3)
 * Bilingual auto-detect (vi / en) + mobile responsive Shadow DOM modals & badges.
 */
(function () {
  'use strict';

  const Detector = globalThis.BloxSafeDetector;
  const I18n = globalThis.BloxSafeI18n;
  if (!Detector || !I18n) return;

  if (window.location.protocol === 'chrome-extension:' || window.location.protocol === 'edge-extension:') {
    return;
  }

  const SVG = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
    shieldCheck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.9-3 9.2-7 10.7C8 20.2 5 15.9 5 11V6l7-3z"/><path d="M9.5 12l1.8 1.8L15 10"/></svg>',
    shieldAlert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.9-3 9.2-7 10.7C8 20.2 5 15.9 5 11V6l7-3z"/><path d="M12 8.5v4.5"/><path d="M12 16h.01"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9L1.8 18.4A2 2 0 0 0 3.5 21.4h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4.5"/><path d="M12 17h.01"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>'
  };

  let state = {
    enabled: true,
    layer1Enabled: true,
    layer3Enabled: true,
    lang: I18n.resolveLanguage('auto'),
    customBlacklist: [],
    customWhitelist: []
  };

  const t = (key, params) => I18n.t(state.lang, key, params);

  const anchorResultMap = new WeakMap();
  const pendingBatchMap = new Map();
  let batchTimer = null;
  let scanTimer = null;
  let domCloneTriggered = false;
  let modalHost = null;
  let previousFocusedElement = null;
  let activeKeyHandler = null;

  const currentHostname = (window.location.hostname || '').toLowerCase();
  const isOnOfficialRoblox = Detector.hostMatchesAny(currentHostname, Detector.OFFICIAL_ROBLOX_ROOTS);

  function sendMessageSafe(payload) {
    return new Promise((resolve) => {
      try {
        if (!chrome || !chrome.runtime || !chrome.runtime.sendMessage) {
          resolve(null);
          return;
        }
        chrome.runtime.sendMessage(payload, (resp) => {
          if (chrome.runtime.lastError) {
            resolve(null);
            return;
          }
          resolve(resp || null);
        });
      } catch (_) {
        resolve(null);
      }
    });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================================
  // Layer 1: In-Page Link Scanner & Inline Badges
  // =========================================================================
  function getSurroundingText(anchor) {
    const container = anchor.closest(
      '[id^="message-content-"], [class*="messageContent"], [role="article"], .bsg-demo-msg, p, li, blockquote'
    );
    if (!container) return '';
    return (container.innerText || container.textContent || '').slice(0, 320);
  }

  function extractTargetHref(anchor) {
    const rawAttr = (anchor.getAttribute('href') || '').trim();
    if (!rawAttr || rawAttr.startsWith('#') || /^(mailto|tel):/i.test(rawAttr)) {
      return '';
    }
    if (/^(javascript|data|vbscript):/i.test(rawAttr)) {
      return rawAttr;
    }
    try {
      return new URL(rawAttr, window.location.href).href;
    } catch (_) {
      return rawAttr;
    }
  }

  function getBadgeInfo(result) {
    if (result.risk === Detector.RISK.SAFE && result.isOfficialRoblox) {
      if (result.robloxInfo && result.robloxInfo.isBloxFruits && result.robloxInfo.isPrivateServer) {
        return { icon: SVG.check, text: t('inline_bf_vip') };
      }
      if (result.robloxInfo && result.robloxInfo.isPrivateServer) {
        return { icon: SVG.check, text: t('inline_rbx_vip') };
      }
      return { icon: SVG.check, text: t('inline_rbx_ok') };
    }

    if (result.risk === Detector.RISK.DANGER) {
      if (result.isMarkdownSpoof) return { icon: SVG.shieldAlert, text: t('inline_md_spoof') };
      if (result.isIpLogger) return { icon: SVG.shieldAlert, text: t('inline_ip_logger') };
      if (result.isCommunityBlacklisted) return { icon: SVG.shieldAlert, text: t('inline_blacklist') };
      if (result.reasons.some((r) => r.code === 'JAVASCRIPT_BOOKMARKLET')) return { icon: SVG.shieldAlert, text: t('inline_cookie_stealer') };
      if (result.reasons.some((r) => r.code === 'IDN_HOMOGRAPH')) return { icon: SVG.shieldAlert, text: t('inline_homograph') };
      return { icon: SVG.shieldAlert, text: t('inline_scam') };
    }

    if (result.risk === Detector.RISK.WARNING) {
      if (result.isShortener) return { icon: SVG.warn, text: t('inline_shortener') };
      return { icon: SVG.warn, text: t('inline_not_roblox') };
    }

    return null;
  }

  function removeExistingBadge(anchor) {
    let next = anchor.nextElementSibling;
    while (
      next &&
      next.classList &&
      (next.classList.contains('bsg-inline-badge') || next.classList.contains('bsg-app-btn'))
    ) {
      const toRemove = next;
      next = next.nextElementSibling;
      toRemove.remove();
    }
    anchor.classList.remove('bsg-link-danger', 'bsg-link-warning', 'bsg-link-safe');
  }

  function applyResultToAnchor(anchor, result) {
    if (!anchor || !anchor.isConnected) return;
    anchorResultMap.set(anchor, result);
    removeExistingBadge(anchor);

    if (result.risk === Detector.RISK.NEUTRAL) return;
    if (result.risk === Detector.RISK.SAFE && !result.isOfficialRoblox) return;

    const info = getBadgeInfo(result);
    if (!info) return;

    const badge = document.createElement('button');
    badge.type = 'button';
    badge.className = `bsg-inline-badge bsg-badge-${result.risk}`;
    badge.innerHTML = `${info.icon}<span>${escapeHtml(info.text)}</span>`;
    badge.setAttribute('data-bsg-ignore', 'true');
    badge.title = result.reasons.length
      ? `BloxSafe Guard: ${result.reasons[0].message}`
      : `BloxSafe Guard: ${result.title}`;

    badge.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openLinkModal(anchor, result);
    });

    if (result.risk === Detector.RISK.DANGER) {
      anchor.classList.add('bsg-link-danger');
    } else if (result.risk === Detector.RISK.WARNING) {
      anchor.classList.add('bsg-link-warning');
    } else if (result.risk === Detector.RISK.SAFE) {
      anchor.classList.add('bsg-link-safe');
    }

    anchor.insertAdjacentElement('afterend', badge);

    if (
      result.risk === Detector.RISK.SAFE &&
      result.isOfficialRoblox &&
      result.robloxInfo &&
      result.robloxInfo.isPrivateServer &&
      result.robloxInfo.appLaunchUrl
    ) {
      const appBtn = document.createElement('a');
      appBtn.className = 'bsg-app-btn';
      appBtn.href = result.robloxInfo.appLaunchUrl;
      appBtn.innerHTML = `${SVG.bolt}<span>${escapeHtml(t('inline_open_app'))}</span>`;
      appBtn.setAttribute('data-bsg-ignore', 'true');
      appBtn.title = t('inline_open_app_title');
      badge.insertAdjacentElement('afterend', appBtn);
    }
  }

  function queueCommunityBatchCheck(url, anchor) {
    if (!pendingBatchMap.has(url)) {
      pendingBatchMap.set(url, new Set());
    }
    pendingBatchMap.get(url).add(anchor);

    if (batchTimer) return;
    batchTimer = setTimeout(async () => {
      batchTimer = null;
      const entries = Array.from(pendingBatchMap.entries());
      pendingBatchMap.clear();
      if (!entries.length) return;

      const urls = entries.map(([u]) => u);
      const resp = await sendMessageSafe({ type: 'CHECK_URL_BATCH', urls });
      if (!resp || !resp.ok || !resp.matches) return;

      for (const [u, anchorSet] of entries) {
        const hit = resp.matches[u];
        if (!hit) continue;
        for (const a of anchorSet) {
          if (a.isConnected) {
            applyResultToAnchor(a, hit);
          }
        }
      }
    }, 140);
  }

  function inspectAnchor(anchor, force = false) {
    if (!state.enabled || !state.layer1Enabled || isOnOfficialRoblox) return;
    if (!anchor || anchor.getAttribute('data-bsg-ignore') === 'true') return;
    if (anchor.closest('[data-bsg-ignore="true"]')) return;

    const href = extractTargetHref(anchor);
    if (!href) return;

    const visibleText = (anchor.textContent || '').trim();
    const signature = `${href}||${visibleText}||${state.lang}`;
    if (!force && anchor.dataset.bsgSig === signature) return;
    anchor.dataset.bsgSig = signature;

    const surroundingText = getSurroundingText(anchor);
    const result = Detector.analyzeUrl(href, {
      visibleText,
      surroundingText,
      lang: state.lang,
      customBlacklist: state.customBlacklist,
      customWhitelist: state.customWhitelist
    });

    applyResultToAnchor(anchor, result);

    if (
      result.risk === Detector.RISK.NEUTRAL &&
      result.hostname &&
      !Detector.hostMatchesAny(result.hostname, Detector.TRUSTED_GENERAL_ROOTS) &&
      !Detector.isLocalOrSafeInternal(result.hostname)
    ) {
      queueCommunityBatchCheck(result.normalizedUrl, anchor);
    }
  }

  function scanLinks(rootNode, force = false) {
    if (!state.enabled || !state.layer1Enabled || isOnOfficialRoblox) return;
    if (!rootNode) return;
    if (rootNode.nodeType === Node.ELEMENT_NODE) {
      if (rootNode.tagName === 'A') {
        inspectAnchor(rootNode, force);
      }
      const anchors = rootNode.querySelectorAll('a[href]');
      for (let i = 0; i < anchors.length; i++) {
        inspectAnchor(anchors[i], force);
      }
    }
  }

  function scheduleFullScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(() => {
      scanTimer = null;
      if (document.body) scanLinks(document.body);
    }, 180);
  }

  document.addEventListener(
    'click',
    (e) => {
      if (!state.enabled || !state.layer1Enabled || isOnOfficialRoblox) return;
      const target = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!target || target.getAttribute('data-bsg-ignore') === 'true') return;

      inspectAnchor(target);
      const result = anchorResultMap.get(target);
      if (!result) return;

      if (result.risk === Detector.RISK.DANGER) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        sendMessageSafe({
          type: 'LOG_BLOCKED_EVENT',
          url: result.normalizedUrl || result.input,
          hostname: result.hostname,
          title: result.title,
          reasons: result.reasons.map((r) => r.message),
          layer: t('layer_1_click')
        });

        openLinkModal(target, result);
      } else if (result.risk === Detector.RISK.WARNING) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        openLinkModal(target, result);
      }
    },
    true
  );

  // =========================================================================
  // Shadow-DOM Modals (Mobile-Friendly, Focus-Trapped, Bilingual)
  // =========================================================================
  function ensureModalHost() {
    if (modalHost && modalHost.isConnected) return modalHost;
    modalHost = document.createElement('div');
    modalHost.id = 'bloxsafe-guard-shadow-host';
    modalHost.setAttribute('data-bsg-ignore', 'true');
    modalHost.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;';
    (document.documentElement || document.body).appendChild(modalHost);
    return modalHost;
  }

  function detachFocusTrap() {
    if (activeKeyHandler) {
      document.removeEventListener('keydown', activeKeyHandler, true);
      activeKeyHandler = null;
    }
  }

  function attachFocusTrap(shadow, allowEscapeClose) {
    detachFocusTrap();
    const getFocusable = () =>
      Array.from(shadow.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'));

    const focusables = getFocusable();
    if (focusables.length > 0) focusables[0].focus();

    activeKeyHandler = (e) => {
      if (e.key === 'Escape' && allowEscapeClose) {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
        return;
      }
      if (e.key === 'Tab') {
        const items = getFocusable();
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        const active = shadow.activeElement;
        if (e.shiftKey) {
          if (active === first || !shadow.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !shadow.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', activeKeyHandler, true);
  }

  function closeModal() {
    detachFocusTrap();
    if (modalHost && modalHost.shadowRoot) {
      modalHost.shadowRoot.innerHTML = '';
      modalHost.style.pointerEvents = 'none';
    }
    if (previousFocusedElement && typeof previousFocusedElement.focus === 'function' && previousFocusedElement.isConnected) {
      previousFocusedElement.focus();
    }
    previousFocusedElement = null;
  }

  function buildModReportText(result, redirectChain) {
    const defanged = Detector.defangUrl(result.normalizedUrl || result.input);
    const reasonText = (result.reasons || []).map((r) => `- ${r.message || r}`).join('\n');
    let chainText = '';
    if (Array.isArray(redirectChain) && redirectChain.length > 1) {
      chainText = `\n${t('report_chain')}:\n${redirectChain.map((u, i) => `  ${i + 1}. ${Detector.defangUrl(u)}`).join('\n')}`;
    }
    return `${t('report_header')}\n• ${t('report_link')}: ${defanged}\n• ${t('report_domain')}: ${result.decodedHostname || result.hostname || 'N/A'}\n• ${t('report_reasons')}:\n${reasonText}${chainText}\n${t('report_footer')}`;
  }

  function getShadowModalCss() {
    return `
      * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
      :focus-visible { outline: 2px solid #38e4ff; outline-offset: 2px; }
      .bsg-backdrop {
        position: fixed; inset: 0; background: rgba(4, 10, 14, 0.84);
        backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center;
        padding: 16px; pointer-events: auto; overflow-y: auto;
        animation: bsgFade 180ms cubic-bezier(0.16, 1, 0.3, 1);
      }
      @keyframes bsgFade { from { opacity: 0; } to { opacity: 1; } }
      .bsg-card {
        width: 100%; max-width: 530px; background: #0c1a20; color: #eef6f8;
        border-radius: 16px; border: 1px solid #2c5162; box-shadow: 0 24px 64px rgba(2, 8, 12, 0.72);
        overflow: hidden; margin: auto;
      }
      .bsg-card.danger { border-color: #7f1d24; }
      .bsg-card.warning { border-color: #6b4b12; }
      .bsg-card.safe { border-color: #175d4a; }
      .bsg-header {
        padding: 18px 20px; display: flex; align-items: flex-start; gap: 13px;
        border-bottom: 1px solid #1c3642;
      }
      .bsg-card.danger .bsg-header { background: #290e12; border-bottom-color: #7f1d24; }
      .bsg-card.warning .bsg-header { background: #281d08; border-bottom-color: #6b4b12; }
      .bsg-card.safe .bsg-header { background: #082721; border-bottom-color: #175d4a; }
      .bsg-icon {
        width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center;
        flex-shrink: 0; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1);
      }
      .bsg-icon svg { width: 20px; height: 20px; }
      .bsg-card.danger .bsg-icon { color: #f87171; border-color: #7f1d24; }
      .bsg-card.warning .bsg-icon { color: #fbbf24; border-color: #6b4b12; }
      .bsg-card.safe .bsg-icon { color: #34d399; border-color: #175d4a; }
      .bsg-title { font-size: 16px; font-weight: 700; margin: 0; line-height: 1.3; letter-spacing: -0.015em; }
      .bsg-sub { font-size: 12px; color: #9bb8c4; margin-top: 4px; }
      .bsg-card.danger .bsg-sub { color: #fecdd3; }
      .bsg-card.warning .bsg-sub { color: #fde68a; }
      .bsg-card.safe .bsg-sub { color: #a7f3d0; }
      .bsg-body { padding: 18px 20px; font-size: 13.5px; line-height: 1.55; }
      .bsg-domain-box {
        background: #060d10; border: 1px solid #1c3642; border-radius: 8px;
        padding: 10px 12px; margin-bottom: 14px; font-family: ui-monospace, Consolas, monospace;
        font-size: 12px; overflow-wrap: anywhere; color: #eef6f8;
      }
      .bsg-compare { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px; }
      .bsg-compare-item { background: #060d10; border: 1px solid #1c3642; border-radius: 8px; padding: 8px 10px; font-size: 12px; }
      .bsg-compare-item.bad { border-color: #7f1d24; }
      .bsg-compare-item.good { border-color: #175d4a; }
      .bsg-compare-label { color: #9bb8c4; font-size: 11px; margin-bottom: 3px; }
      .bsg-bad { color: #fecdd3; font-weight: 700; font-family: ui-monospace, Consolas, monospace; overflow-wrap: anywhere; }
      .bsg-good { color: #a7f3d0; font-weight: 700; font-family: ui-monospace, Consolas, monospace; }
      .bsg-reasons { margin: 0 0 12px; padding-left: 18px; color: #eef6f8; }
      .bsg-reasons li { margin-bottom: 6px; }
      .bsg-chain {
        background: #060d10; border: 1px dashed #2c5162; border-radius: 8px;
        padding: 10px 12px; margin-bottom: 14px; font-size: 12px;
      }
      .bsg-chain-step { font-family: ui-monospace, Consolas, monospace; color: #38e4ff; margin-top: 4px; overflow-wrap: anywhere; }
      .bsg-actions {
        display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 14px 20px;
        background: #060d10; border-top: 1px solid #1c3642;
      }
      .bsg-btn {
        display: inline-flex; align-items: center; justify-content: center; gap: 6px;
        border: 1px solid transparent; border-radius: 8px; min-height: 38px; padding: 0 14px;
        font-size: 12.5px; font-weight: 600; cursor: pointer; touch-action: manipulation;
        transition: background 140ms ease, transform 140ms ease;
      }
      .bsg-btn:active { transform: scale(0.98); }
      .bsg-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .bsg-btn-primary { background: #10b981; color: #031f16; }
      .bsg-btn-primary:hover { background: #34d399; }
      .bsg-btn-accent { background: #38e4ff; color: #041519; }
      .bsg-btn-accent:hover { background: #67ecff; }
      .bsg-btn-warn { background: #f59e0b; color: #211402; }
      .bsg-btn-warn:hover { background: #fbbf24; }
      .bsg-btn-secondary { background: #102129; color: #eef6f8; border-color: #2c5162; }
      .bsg-btn-secondary:hover { background: #162e39; }
      .bsg-btn-ghost { background: transparent; color: #9bb8c4; font-size: 12px; margin-left: auto; }
      .bsg-btn-ghost:hover { color: #eef6f8; }
      .bsg-status-note { font-size: 12px; color: #38e4ff; margin-top: 6px; min-height: 16px; }
      .bsg-ext-note {
        padding: 10px 20px 12px;
        background: #04090c;
        border-top: 1px solid #152b35;
        font-size: 11.5px;
        line-height: 1.5;
        color: #9bb8c4;
      }
      @media (max-width: 480px) {
        .bsg-backdrop { padding: 10px; }
        .bsg-header, .bsg-body, .bsg-actions { padding: 14px 16px; }
        .bsg-ext-note { padding: 10px 16px 12px; }
        .bsg-compare { grid-template-columns: 1fr; }
        .bsg-btn { min-height: 44px; flex: 1 1 auto; }
        .bsg-btn-ghost { margin-left: 0; width: 100%; }
      }
      @media (prefers-reduced-motion: reduce) {
        .bsg-backdrop { animation: none; }
        .bsg-btn { transition: none; }
      }
    `;
  }

  function openLinkModal(anchor, initialResult) {
    previousFocusedElement = document.activeElement;
    const host = ensureModalHost();
    const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
    host.style.pointerEvents = 'auto';

    let currentResult = initialResult;
    let redirectChain = [initialResult.normalizedUrl || initialResult.input];
    let trustConfirmStep = 0;

    function render(resolving = false, copyFeedback = '') {
      const risk = currentResult.risk;
      const icon = risk === 'danger' ? SVG.shieldAlert : (risk === 'warning' ? SVG.warn : SVG.shieldCheck);
      const reasonsHtml = (currentResult.reasons || [])
        .map((r) => `<li>${escapeHtml(r.message || r)}</li>`)
        .join('');

      const chainHtml = redirectChain.length > 1
        ? `<div class="bsg-chain">
             <strong>${escapeHtml(t('modal_chain_header'))}</strong>
             ${redirectChain.map((u, idx) => `<div class="bsg-chain-step">${idx + 1}. ${escapeHtml(Detector.defangUrl(u))}</div>`).join('')}
           </div>`
        : '';

      const compareHtml = risk === 'danger' && currentResult.hostname
        ? `<div class="bsg-compare">
             <div class="bsg-compare-item bad">
               <div class="bsg-compare-label">${escapeHtml(t('diff_bad_label'))}</div>
               <div class="bsg-bad">${escapeHtml(currentResult.decodedHostname || currentResult.hostname)}</div>
             </div>
             <div class="bsg-compare-item good">
               <div class="bsg-compare-label">${escapeHtml(t('diff_good_label'))}</div>
               <div class="bsg-good">www.roblox.com</div>
             </div>
           </div>`
        : '';

      const canOpenWebUrl = /^https?:\/\//i.test(currentResult.normalizedUrl || '');
      const showUnshortenBtn = currentResult.isShortener && !currentResult.isIpLogger && redirectChain.length === 1;
      const showSafeJoinBtn = currentResult.risk === 'safe' && currentResult.isOfficialRoblox && currentResult.robloxInfo;
      const showDirectAppBtn = Boolean(showSafeJoinBtn && currentResult.robloxInfo.appLaunchUrl);
      const showProceedBtn = currentResult.risk === 'warning' && canOpenWebUrl;
      const showTrustDangerBtn = currentResult.risk === 'danger' && canOpenWebUrl;
      const showExtNotice = currentResult.risk === 'danger' || currentResult.risk === 'warning';

      shadow.innerHTML = `
        <style>${getShadowModalCss()}</style>
        <div class="bsg-backdrop" id="bsg-backdrop">
          <div class="bsg-card ${escapeHtml(risk)}" role="dialog" aria-modal="true" aria-labelledby="bsg-modal-title">
            <div class="bsg-header">
              <div class="bsg-icon">${icon}</div>
              <div>
                <h3 class="bsg-title" id="bsg-modal-title">${escapeHtml(currentResult.title)}</h3>
                <div class="bsg-sub">${escapeHtml(t('modal_subtitle'))}</div>
              </div>
            </div>
            <div class="bsg-body">
              <div class="bsg-domain-box">${escapeHtml(risk === 'safe' ? currentResult.normalizedUrl : Detector.defangUrl(currentResult.normalizedUrl || currentResult.input))}</div>
              ${compareHtml}
              ${chainHtml}
              <ul class="bsg-reasons">${reasonsHtml || `<li>${escapeHtml(t('neutral_reason'))}</li>`}</ul>
              <div class="bsg-status-note" role="status" aria-live="polite">${resolving ? escapeHtml(t('modal_resolving')) : escapeHtml(copyFeedback)}</div>
            </div>
            <div class="bsg-actions">
              <button class="bsg-btn bsg-btn-primary" id="bsg-close" type="button">${escapeHtml(t('modal_btn_close_safe'))}</button>
              ${showDirectAppBtn ? `<button class="bsg-btn bsg-btn-accent" id="bsg-direct-app" type="button">${escapeHtml(t('btn_open_app'))}</button>` : ''}
              ${showSafeJoinBtn ? `<button class="bsg-btn bsg-btn-secondary" id="bsg-safe-join" type="button">${escapeHtml(t('btn_open_web'))}</button>` : ''}
              ${showUnshortenBtn ? `<button class="bsg-btn bsg-btn-warn" id="bsg-unshorten" type="button" ${resolving ? 'disabled' : ''}>${escapeHtml(t('modal_btn_unshorten'))}</button>` : ''}
              ${risk === 'danger' ? `<button class="bsg-btn bsg-btn-secondary" id="bsg-copy-report" type="button">${escapeHtml(t('btn_copy_report'))}</button>` : ''}
              ${showProceedBtn ? `<button class="bsg-btn bsg-btn-ghost" id="bsg-proceed" type="button">${escapeHtml(t('modal_btn_proceed'))}</button>` : ''}
              ${showTrustDangerBtn ? `<button class="bsg-btn bsg-btn-ghost" id="bsg-trust-open" type="button">${escapeHtml(trustConfirmStep === 1 ? t('modal_btn_trust_open_confirm') : t('modal_btn_trust_open'))}</button>` : ''}
            </div>
            ${showExtNotice ? `<div class="bsg-ext-note">${escapeHtml(t('ext_notice_footer'))}</div>` : ''}
          </div>
        </div>
      `;

      shadow.getElementById('bsg-backdrop').addEventListener('click', (ev) => {
        if (ev.target.id === 'bsg-backdrop') closeModal();
      });
      shadow.getElementById('bsg-close').addEventListener('click', closeModal);

      const directAppBtn = shadow.getElementById('bsg-direct-app');
      if (directAppBtn) {
        directAppBtn.addEventListener('click', () => {
          window.location.href = currentResult.robloxInfo.appLaunchUrl;
          closeModal();
        });
      }

      const safeJoinBtn = shadow.getElementById('bsg-safe-join');
      if (safeJoinBtn) {
        safeJoinBtn.addEventListener('click', () => {
          sendMessageSafe({ type: 'SKIP_APP_LAUNCH_ONCE', url: currentResult.robloxInfo.safeJoinUrl }).then(() => {
            window.open(currentResult.robloxInfo.safeJoinUrl, '_blank', 'noopener,noreferrer');
            closeModal();
          });
        });
      }

      const unshortenBtn = shadow.getElementById('bsg-unshorten');
      if (unshortenBtn) {
        unshortenBtn.addEventListener('click', async () => {
          render(true);
          const resp = await sendMessageSafe({
            type: 'CHECK_URL',
            url: currentResult.normalizedUrl,
            resolveRedirects: true
          });
          if (resp && resp.ok && resp.analysis) {
            currentResult = resp.analysis;
            redirectChain = resp.redirectChain || redirectChain;
            trustConfirmStep = 0;
            applyResultToAnchor(anchor, currentResult);
            if (currentResult.risk === Detector.RISK.DANGER) {
              sendMessageSafe({
                type: 'LOG_BLOCKED_EVENT',
                url: currentResult.normalizedUrl,
                hostname: currentResult.hostname,
                title: currentResult.title,
                reasons: currentResult.reasons.map((r) => r.message),
                layer: t('layer_1_unshorten'),
                redirectChain
              });
            }
            render(false, t('modal_resolved'));
          } else {
            render(false, t('modal_resolve_fail'));
          }
        });
      }

      const copyBtn = shadow.getElementById('bsg-copy-report');
      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          const text = buildModReportText(currentResult, redirectChain);
          try {
            await navigator.clipboard.writeText(text);
            render(false, t('toast_copied_report'));
          } catch (_) {
            render(false, t('toast_clipboard_err'));
          }
        });
      }

      const proceedBtn = shadow.getElementById('bsg-proceed');
      if (proceedBtn) {
        proceedBtn.addEventListener('click', () => {
          const targetHref = currentResult.normalizedUrl;
          closeModal();
          window.open(targetHref, '_blank', 'noopener,noreferrer');
        });
      }

      const trustOpenBtn = shadow.getElementById('bsg-trust-open');
      if (trustOpenBtn) {
        trustOpenBtn.addEventListener('click', async () => {
          if (trustConfirmStep === 0) {
            trustConfirmStep = 1;
            render(false, t('modal_trust_warn'));
            return;
          }
          const targetHref = currentResult.normalizedUrl;
          const targetHost = currentResult.hostname;
          await sendMessageSafe({ type: 'ALLOW_ONCE', hostname: targetHost });
          closeModal();
          window.open(targetHref, '_blank', 'noopener,noreferrer');
        });
      }

      attachFocusTrap(shadow, true);
    }

    render(false);
  }

  // =========================================================================
  // Layer 3: DOM Fake Roblox Login Detector
  // =========================================================================
  function collectDomSignals() {
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    const usernameInputs = document.querySelectorAll(
      'input[name*="user" i], input[id*="user" i], input[placeholder*="username" i], input[placeholder*="tài khoản" i], input[autocomplete="username"]'
    );
    const hasRbxCdnAsset = Boolean(
      document.querySelector('img[src*="rbxcdn.com"], link[href*="rbxcdn.com"], img[src*="roblox.com"], link[href*="roblox.com"]')
    );
    const faviconEl = document.querySelector('link[rel*="icon"]');
    const faviconMentionsRoblox = Boolean(faviconEl && /roblox|rbxcdn/i.test(faviconEl.getAttribute('href') || ''));
    const demoMarker = Boolean(
      document.querySelector('meta[name="bloxsafe-demo-clone"]') ||
      /fake-roblox-login\.html/i.test(window.location.pathname || '')
    );

    return {
      hostname: currentHostname,
      title: document.title || '',
      hasPasswordInput: passwordInputs.length > 0,
      hasUsernameInput: usernameInputs.length > 0,
      bodyTextSample: (document.body ? document.body.innerText : '').slice(0, 4000),
      referencesRbxCdn: hasRbxCdnAsset,
      faviconMentionsRoblox,
      allowLocalDemo: demoMarker,
      lang: state.lang
    };
  }

  function showDomCloneShield(evalResult) {
    if (domCloneTriggered) return;
    domCloneTriggered = true;
    previousFocusedElement = document.activeElement;

    const pwInputs = document.querySelectorAll('input[type="password"]');
    pwInputs.forEach((inp) => {
      inp.value = '';
      inp.readOnly = true;
      inp.disabled = true;
      inp.setAttribute('autocomplete', 'off');
    });

    sendMessageSafe({
      type: 'REPORT_DOM_CLONE',
      url: window.location.href,
      hostname: currentHostname,
      reasons: evalResult.reasons
    });

    const host = ensureModalHost();
    const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
    host.style.pointerEvents = 'auto';

    let confirmUnlock = false;

    function renderOverlay(note = '') {
      shadow.innerHTML = `
        <style>${getShadowModalCss()}
          .bsg-backdrop { background: rgba(34, 8, 12, 0.94); }
          .bsg-card { max-width: 560px; border: 1px solid #f87171; }
        </style>
        <div class="bsg-backdrop">
          <div class="bsg-card danger" role="alertdialog" aria-modal="true" aria-labelledby="bsg-clone-title">
            <div class="bsg-header">
              <div class="bsg-icon">${SVG.shieldAlert}</div>
              <div>
                <h3 class="bsg-title" id="bsg-clone-title">${escapeHtml(t('clone_title'))}</h3>
                <div class="bsg-sub">${escapeHtml(t('clone_subtitle'))}</div>
              </div>
            </div>
            <div class="bsg-body">
              <p style="margin:0 0 12px;color:#fecdd3;font-weight:600;">${escapeHtml(t('clone_warning'))}</p>
              <div class="bsg-compare">
                <div class="bsg-compare-item bad">
                  <div class="bsg-compare-label">${escapeHtml(t('clone_current_host'))}</div>
                  <div class="bsg-bad">${escapeHtml(currentHostname || window.location.href)}</div>
                </div>
                <div class="bsg-compare-item good">
                  <div class="bsg-compare-label">${escapeHtml(t('clone_official_host'))}</div>
                  <div class="bsg-good">www.roblox.com</div>
                </div>
              </div>
              <ul class="bsg-reasons">
                ${evalResult.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
              </ul>
              <div class="bsg-status-note" role="status" aria-live="polite">${escapeHtml(note)}</div>
            </div>
            <div class="bsg-actions">
              <button class="bsg-btn bsg-btn-primary" id="bsg-leave" type="button">${escapeHtml(t('clone_btn_leave'))}</button>
              <button class="bsg-btn bsg-btn-secondary" id="bsg-copy" type="button">${escapeHtml(t('btn_copy_report'))}</button>
              <button class="bsg-btn bsg-btn-ghost" id="bsg-ignore" type="button">
                ${escapeHtml(confirmUnlock ? t('clone_btn_ignore_confirm') : t('clone_btn_ignore'))}
              </button>
            </div>
            <div class="bsg-ext-note">${escapeHtml(t('ext_notice_footer'))}</div>
          </div>
        </div>
      `;

      shadow.getElementById('bsg-leave').addEventListener('click', () => {
        if (window.history.length > 1) {
          window.history.back();
        } else {
          window.location.href = 'https://www.roblox.com/';
        }
      });

      shadow.getElementById('bsg-copy').addEventListener('click', async () => {
        const text = buildModReportText(
          {
            normalizedUrl: window.location.href,
            hostname: currentHostname,
            decodedHostname: currentHostname,
            reasons: evalResult.reasons.map((m) => ({ message: m }))
          },
          []
        );
        try {
          await navigator.clipboard.writeText(text);
          renderOverlay(t('toast_copied_report'));
        } catch (_) {
          renderOverlay(t('toast_clipboard_err'));
        }
      });

      shadow.getElementById('bsg-ignore').addEventListener('click', () => {
        if (!confirmUnlock) {
          confirmUnlock = true;
          renderOverlay(t('clone_ignore_warn'));
          return;
        }
        pwInputs.forEach((inp) => {
          inp.readOnly = false;
          inp.disabled = false;
        });
        closeModal();
      });

      attachFocusTrap(shadow, false);
    }

    renderOverlay();
  }

  function runLayer3DomCheck() {
    if (!state.enabled || !state.layer3Enabled || domCloneTriggered || isOnOfficialRoblox) return;
    if (!document.body) return;
    if (state.customWhitelist.length && Detector.hostMatchesAny(currentHostname, state.customWhitelist)) {
      return;
    }

    const signals = collectDomSignals();
    const evalResult = Detector.evaluateDomCloneSignals(signals);
    if (evalResult.isClone) {
      showDomCloneShield(evalResult);
    }
  }

  // =========================================================================
  // Bootstrap & MutationObserver
  // =========================================================================
  async function init() {
    const resp = await sendMessageSafe({ type: 'GET_STATE' });
    if (resp && resp.ok && resp.settings) {
      state = {
        enabled: resp.settings.enabled !== false,
        layer1Enabled: resp.settings.layer1Enabled !== false,
        layer3Enabled: resp.settings.layer3Enabled !== false,
        lang: resp.resolvedLang || I18n.resolveLanguage(resp.settings.language),
        customBlacklist: resp.settings.customBlacklist || [],
        customWhitelist: resp.settings.customWhitelist || []
      };
    }

    if (!state.enabled) return;

    const onReady = () => {
      if (state.layer1Enabled && !isOnOfficialRoblox) {
        scanLinks(document.body);
        const observer = new MutationObserver((mutations) => {
          let hasAdded = false;
          for (const m of mutations) {
            if (m.addedNodes && m.addedNodes.length > 0) {
              hasAdded = true;
              break;
            }
          }
          if (hasAdded) scheduleFullScan();
        });
        if (document.body) {
          observer.observe(document.body, { childList: true, subtree: true });
        }
      }

      if (state.layer3Enabled && !isOnOfficialRoblox) {
        runLayer3DomCheck();
        setTimeout(runLayer3DomCheck, 1300);
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', onReady, { once: true });
    } else {
      onReady();
    }
  }

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.settings && changes.settings.newValue) {
        const s = changes.settings.newValue;
        const prevLang = state.lang;
        state.enabled = s.enabled !== false;
        state.layer1Enabled = s.layer1Enabled !== false;
        state.layer3Enabled = s.layer3Enabled !== false;
        state.lang = I18n.resolveLanguage(s.language);
        state.customBlacklist = s.customBlacklist || [];
        state.customWhitelist = s.customWhitelist || [];
        if (state.enabled && state.layer1Enabled && document.body) {
          scanLinks(document.body, prevLang !== state.lang);
        }
      }
    });
  } catch (_) {}

  init();
})();
