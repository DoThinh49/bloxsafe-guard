(function () {
  'use strict';

  const Detector = window.BloxSafeDetector;
  const I18n = window.BloxSafeI18n;
  let currentLang = I18n.resolveLanguage('auto');
  let lastInspectData = null;
  let toastTimer = null;
  let clearHistoryArmed = false;
  let clearHistoryResetTimer = null;

  const t = (key, params) => I18n.t(currentLang, key, params);

  const SVG = {
    shieldCheck: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.9-3 9.2-7 10.7C8 20.2 5 15.9 5 11V6l7-3z"/><path d="M9.5 12l1.8 1.8L15 10"/></svg>',
    shieldAlert: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.9-3 9.2-7 10.7C8 20.2 5 15.9 5 11V6l7-3z"/><path d="M12 8.5v4.5"/><path d="M12 16h.01"/></svg>',
    alertTriangle: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9L1.8 18.4A2 2 0 0 0 3.5 21.4h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4.5"/><path d="M12 17h.01"/></svg>',
    link: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.1 0l2.8-2.8a5 5 0 0 0-7.1-7.1L11.2 4.7"/><path d="M14 11a5 5 0 0 0-7.1 0L4.1 13.8a5 5 0 0 0 7.1 7.1l1.6-1.6"/></svg>',
    bolt: '<svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>',
    external: '<svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg>',
    copy: '<svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    ban: '<svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>',
    close: '<svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>'
  };

  function applyStaticTranslations(lang) {
    currentLang = lang === 'vi' ? 'vi' : 'en';
    document.documentElement.lang = currentLang;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder));
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      el.setAttribute('title', t(el.dataset.i18nTitle));
    });
    const masterInput = document.getElementById('toggle-master');
    if (masterInput) masterInput.setAttribute('aria-label', t('master_toggle_aria'));
  }

  function sendMsg(payload) {
    return new Promise((resolve) => {
      if (typeof chrome === 'undefined' || !chrome.runtime || typeof chrome.runtime.sendMessage !== 'function') {
        resolve({ ok: false });
        return;
      }
      chrome.runtime.sendMessage(payload, (resp) => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, error: chrome.runtime.lastError.message });
          return;
        }
        resolve(resp || { ok: false });
      });
    });
  }

  function showToast(text) {
    const el = document.getElementById('toast');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3000);
  }

  function setFieldError(inputId, errorId, message) {
    const inp = document.getElementById(inputId);
    const err = document.getElementById(errorId);
    if (!inp || !err) return;
    if (message) {
      inp.setAttribute('aria-invalid', 'true');
      err.textContent = message;
      err.classList.remove('hidden');
    } else {
      inp.removeAttribute('aria-invalid');
      err.textContent = '';
      err.classList.add('hidden');
    }
  }

  function formatNumber(n) {
    return Number(n || 0).toLocaleString(currentLang === 'vi' ? 'vi-VN' : 'en-US');
  }

  // =========================================================================
  // Accessible Tab Switching
  // =========================================================================
  const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));

  function activateTab(btn) {
    tabButtons.forEach((b) => {
      const isSelected = b === btn;
      b.classList.toggle('active', isSelected);
      b.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      b.setAttribute('tabindex', isSelected ? '0' : '-1');
      const panel = document.getElementById(`tab-${b.dataset.tab}`);
      if (panel) panel.classList.toggle('active', isSelected);
    });
  }

  tabButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => activateTab(btn));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const nextBtn = tabButtons[(idx + dir + tabButtons.length) % tabButtons.length];
        activateTab(nextBtn);
        nextBtn.focus();
      }
    });
  });

  // =========================================================================
  // Render State & Live Protection Status Summary
  // =========================================================================
  function updateShieldStatus(settings) {
    const masterOn = settings.enabled !== false;
    const dot = document.getElementById('status-dot');
    const text = document.getElementById('status-text');
    if (!dot || !text) return;

    if (!masterOn) {
      dot.className = 'status-dot';
      text.textContent = t('status_paused');
      return;
    }

    const activeCount = [
      settings.layer1Enabled !== false,
      settings.layer2Enabled !== false,
      settings.layer3Enabled !== false
    ].filter(Boolean).length;

    if (activeCount === 3) {
      dot.className = 'status-dot active';
      text.textContent = t('status_all_on');
    } else if (activeCount === 0) {
      dot.className = 'status-dot';
      text.textContent = t('status_paused');
    } else {
      dot.className = 'status-dot partial';
      text.textContent = t('status_partial', { active: activeCount });
    }
  }

  function renderState(data) {
    if (!data || !data.ok) return;
    const { settings, stats, history, communityMeta, resolvedLang } = data;

    const lang = resolvedLang || I18n.resolveLanguage(settings.language);
    applyStaticTranslations(lang);

    document.getElementById('toggle-master').checked = settings.enabled !== false;
    document.getElementById('select-language').value = settings.language || 'auto';
    updateShieldStatus(settings);

    document.getElementById('stat-blocked').textContent = formatNumber(stats.blockedCount);
    document.getElementById('stat-verified').textContent = formatNumber(stats.verifiedCount);
    document.getElementById('stat-community').textContent = formatNumber(communityMeta.totalCount);

    const countBadge = document.getElementById('history-tab-count');
    const histLen = (history || []).length;
    countBadge.textContent = histLen > 99 ? '99+' : String(histLen);
    countBadge.classList.toggle('hidden', histLen === 0);

    document.getElementById('toggle-layer1').checked = settings.layer1Enabled !== false;
    document.getElementById('toggle-layer2').checked = settings.layer2Enabled !== false;
    document.getElementById('toggle-layer3').checked = settings.layer3Enabled !== false;
    document.getElementById('toggle-direct-app').checked = settings.directAppLaunchEnabled !== false;
    document.getElementById('toggle-community').checked = settings.communitySyncEnabled !== false;

    const syncText = document.getElementById('sync-status-text');
    syncText.textContent = communityMeta.totalCount > 0
      ? t('community_synced_summary', {
          count: formatNumber(communityMeta.totalCount),
          time: I18n.formatTimeAgo(currentLang, communityMeta.lastSyncedAt)
        })
      : (communityMeta.syncing ? t('community_syncing') : t('community_not_synced'));

    const feedListEl = document.getElementById('feed-status-list');
    feedListEl.innerHTML = '';
    (communityMeta.feedStatus || []).forEach((f) => {
      const row = document.createElement('div');
      row.className = 'feed-row';

      const left = document.createElement('span');
      left.textContent = f.name;

      const right = document.createElement('span');
      right.className = `feed-state tabular ${f.ok ? 'feed-ok' : 'feed-err'}`;
      const dot = document.createElement('span');
      dot.className = 'feed-dot';
      dot.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = f.ok
        ? t('community_feed_count', { count: formatNumber(f.count) })
        : t('community_feed_error', { error: f.error || 'offline' });
      right.append(dot, label);

      row.append(left, right);
      feedListEl.appendChild(row);
    });

    renderChips('custom-feeds-chips', settings.customFeedUrls || [], async (url) => {
      showToast(t('toast_feed_removed'));
      const resp = await sendMsg({ type: 'REMOVE_CUSTOM_FEED', url });
      if (resp.ok) refreshAll();
    });

    renderChips('blacklist-chips', settings.customBlacklist || [], async (domain) => {
      const resp = await sendMsg({ type: 'REMOVE_CUSTOM_BLACKLIST', domain });
      if (resp.ok) refreshAll();
    });

    renderChips('whitelist-chips', settings.customWhitelist || [], async (domain) => {
      const resp = await sendMsg({ type: 'REMOVE_CUSTOM_WHITELIST', domain });
      if (resp.ok) refreshAll();
    });

    renderHistory(history || []);
  }

  function renderChips(containerId, items, onRemove) {
    const el = document.getElementById(containerId);
    el.innerHTML = '';
    items.forEach((item) => {
      const chip = document.createElement('div');
      chip.className = 'chip';
      const span = document.createElement('span');
      span.textContent = item;
      span.title = item;
      const del = document.createElement('button');
      del.type = 'button';
      del.setAttribute('aria-label', `Remove ${item}`);
      del.innerHTML = SVG.close;
      del.addEventListener('click', () => onRemove(item));
      chip.append(span, del);
      el.appendChild(chip);
    });
  }

  function renderHistory(items) {
    const el = document.getElementById('history-list');
    el.innerHTML = '';
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'history-empty';
      empty.innerHTML = `${SVG.shieldCheck}<span>${t('history_empty')}</span>`;
      const ctaBtn = document.createElement('button');
      ctaBtn.type = 'button';
      ctaBtn.className = 'btn btn-secondary btn-sm';
      ctaBtn.textContent = t('history_empty_cta');
      ctaBtn.addEventListener('click', () => {
        activateTab(document.getElementById('tab-btn-inspector'));
        document.getElementById('inspect-input').focus();
      });
      empty.appendChild(ctaBtn);
      el.appendChild(empty);
      return;
    }

    items.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'history-item';

      const top = document.createElement('div');
      top.className = 'history-top';

      const layer = document.createElement('span');
      layer.className = 'history-layer';
      layer.innerHTML = SVG.shieldAlert;
      const layerText = document.createElement('span');
      layerText.textContent = item.layer || t('layer_2_tab');
      layer.appendChild(layerText);

      const time = document.createElement('span');
      time.className = 'history-time tabular';
      time.textContent = I18n.formatTimeAgo(currentLang, item.timestamp);
      top.append(layer, time);

      const urlDiv = document.createElement('div');
      urlDiv.className = 'history-url mono-url';
      urlDiv.textContent = item.defangedUrl || Detector.defangUrl(item.url);

      const reasonDiv = document.createElement('div');
      reasonDiv.className = 'history-reason';
      reasonDiv.textContent = (item.reasons && item.reasons[0]) || item.title;

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn-secondary btn-sm';
      copyBtn.innerHTML = `${SVG.copy}<span>${t('btn_copy_report')}</span>`;
      copyBtn.addEventListener('click', async () => {
        const text = `${t('report_header')}\n• ${t('report_link')}: ${item.defangedUrl || Detector.defangUrl(item.url)}\n• ${t('report_domain')}: ${item.hostname || 'N/A'}\n• ${t('report_reasons')}: ${(item.reasons || [item.title]).join(' | ')}`;
        await navigator.clipboard.writeText(text);
        showToast(t('toast_copied_report'));
      });

      card.append(top, urlDiv, reasonDiv, copyBtn);
      el.appendChild(card);
    });
  }

  async function refreshAll() {
    const data = await sendMsg({ type: 'GET_STATE' });
    renderState(data);
  }

  // =========================================================================
  // Tab 1: Manual Link Inspector & Direct App Launch
  // =========================================================================
  const inspectInput = document.getElementById('inspect-input');
  inspectInput.addEventListener('input', () => setFieldError('inspect-input', 'inspect-error', ''));

  async function runInspector() {
    const raw = inspectInput.value.trim();
    if (!raw) {
      setFieldError('inspect-input', 'inspect-error', t('inspect_err_empty'));
      inspectInput.focus();
      return;
    }

    setFieldError('inspect-input', 'inspect-error', '');
    const btn = document.getElementById('btn-inspect');
    btn.disabled = true;
    btn.textContent = t('inspect_btn_loading');

    const resp = await sendMsg({
      type: 'CHECK_URL',
      url: raw,
      resolveRedirects: true
    });

    btn.disabled = false;
    btn.textContent = t('inspect_btn');

    if (!resp || !resp.ok || !resp.analysis) {
      setFieldError('inspect-input', 'inspect-error', t('inspect_err_fail'));
      return;
    }

    lastInspectData = { raw, analysis: resp.analysis, redirectChain: resp.redirectChain || [] };
    renderInspectResult(resp.analysis, resp.redirectChain || []);
    refreshAll();
  }

  function renderInspectResult(analysis, redirectChain) {
    const card = document.getElementById('inspect-result');
    card.className = `verdict-card ${analysis.risk}`;
    card.classList.remove('hidden');

    const iconMap = {
      safe: SVG.shieldCheck,
      warning: SVG.alertTriangle,
      danger: SVG.shieldAlert,
      neutral: SVG.link
    };
    const badgeMap = {
      safe: t('badge_safe'),
      warning: t('badge_warning'),
      danger: t('badge_danger'),
      neutral: t('badge_neutral')
    };

    document.getElementById('res-icon').innerHTML = iconMap[analysis.risk] || SVG.link;
    document.getElementById('res-badge').textContent = badgeMap[analysis.risk] || t('badge_neutral');
    document.getElementById('res-title').textContent = analysis.title;
    document.getElementById('res-domain').textContent = analysis.decodedHostname || analysis.hostname || analysis.normalizedUrl;

    const diffEl = document.getElementById('res-diff');
    if (analysis.risk === Detector.RISK.DANGER && (analysis.decodedHostname || analysis.hostname)) {
      document.getElementById('diff-bad-host').textContent = analysis.decodedHostname || analysis.hostname;
      diffEl.classList.remove('hidden');
    } else {
      diffEl.classList.add('hidden');
    }

    const metaEl = document.getElementById('res-meta');
    const metaLines = [];
    if (analysis.robloxInfo) {
      metaLines.push(`${t('meta_type')}: ${analysis.robloxInfo.category}`);
      if (analysis.robloxInfo.placeName) {
        metaLines.push(`${t('meta_game')}: ${analysis.robloxInfo.placeName}`);
      }
      if (analysis.robloxInfo.serverCode) {
        const code = analysis.robloxInfo.serverCode;
        metaLines.push(`${t('meta_code')}: ${code.slice(0, 28)}${code.length > 28 ? '…' : ''}`);
      }
    }
    if (metaLines.length) {
      metaEl.textContent = metaLines.join('\n');
      metaEl.classList.remove('hidden');
    } else {
      metaEl.classList.add('hidden');
    }

    const chainEl = document.getElementById('res-chain');
    if (redirectChain.length > 1) {
      chainEl.classList.remove('hidden');
      chainEl.textContent =
        `${t('chain_title')}\n` +
        redirectChain.map((u, idx) => `${idx + 1}. ${Detector.defangUrl(u)}`).join('\n');
    } else {
      chainEl.classList.add('hidden');
    }

    const reasonsEl = document.getElementById('res-reasons');
    reasonsEl.innerHTML = '';
    const reasons = analysis.reasons.length
      ? analysis.reasons
      : [{ message: t('neutral_reason') }];
    reasons.forEach((r) => {
      const li = document.createElement('li');
      li.textContent = r.message || r;
      reasonsEl.appendChild(li);
    });

    const actionsEl = document.getElementById('res-actions');
    actionsEl.innerHTML = '';

    if (analysis.risk === Detector.RISK.SAFE && analysis.isOfficialRoblox && analysis.robloxInfo) {
      if (analysis.robloxInfo.appLaunchUrl) {
        const appBtn = document.createElement('button');
        appBtn.type = 'button';
        appBtn.className = 'btn btn-accent btn-sm';
        appBtn.innerHTML = `${SVG.bolt}<span>${t('btn_open_app')}</span>`;
        appBtn.addEventListener('click', () => {
          const params = new URLSearchParams();
          params.set(
            'data',
            JSON.stringify({
              webUrl: analysis.robloxInfo.safeJoinUrl,
              appUrl: analysis.robloxInfo.appLaunchUrl,
              category: analysis.robloxInfo.category,
              placeName: analysis.robloxInfo.placeName || '',
              lang: currentLang
            })
          );
          chrome.tabs.create({ url: chrome.runtime.getURL(`src/launcher/launch.html?${params.toString()}`) });
        });
        actionsEl.appendChild(appBtn);
      }

      const joinBtn = document.createElement('button');
      joinBtn.type = 'button';
      joinBtn.className = analysis.robloxInfo.appLaunchUrl ? 'btn btn-secondary btn-sm' : 'btn btn-safe btn-sm';
      joinBtn.innerHTML = `${SVG.external}<span>${t('btn_open_web')}</span>`;
      joinBtn.addEventListener('click', async () => {
        await sendMsg({ type: 'SKIP_APP_LAUNCH_ONCE', url: analysis.robloxInfo.safeJoinUrl });
        chrome.tabs.create({ url: analysis.robloxInfo.safeJoinUrl });
      });
      actionsEl.appendChild(joinBtn);
    }

    if (analysis.risk === Detector.RISK.DANGER) {
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn-secondary btn-sm';
      copyBtn.innerHTML = `${SVG.copy}<span>${t('btn_copy_report')}</span>`;
      copyBtn.addEventListener('click', async () => {
        const text = `${t('report_header')}\n• ${t('report_link')}: ${Detector.defangUrl(analysis.normalizedUrl)}\n• ${t('report_domain')}: ${analysis.decodedHostname || analysis.hostname}\n• ${t('report_reasons')}: ${reasons.map((r) => r.message || r).join(' | ')}`;
        await navigator.clipboard.writeText(text);
        showToast(t('toast_copied_report'));
      });
      actionsEl.appendChild(copyBtn);

      if (analysis.hostname) {
        const blBtn = document.createElement('button');
        blBtn.type = 'button';
        blBtn.className = 'btn btn-danger btn-sm';
        blBtn.innerHTML = `${SVG.ban}<span>${t('btn_block_domain')}</span>`;
        blBtn.addEventListener('click', async () => {
          const r = await sendMsg({ type: 'ADD_CUSTOM_BLACKLIST', domain: analysis.hostname });
          if (r.ok) {
            showToast(t('toast_domain_blocked', { domain: analysis.hostname }));
            refreshAll();
          }
        });
        actionsEl.appendChild(blBtn);
      }
    }
  }

  document.getElementById('btn-inspect').addEventListener('click', runInspector);
  inspectInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      runInspector();
    }
  });

  // Safe Username Search
  const usernameInput = document.getElementById('username-input');
  usernameInput.addEventListener('input', () => setFieldError('username-input', 'username-error', ''));

  function openUserSearch() {
    const safeUrl = Detector.buildSafeUserSearchUrl(usernameInput.value);
    if (!safeUrl) {
      setFieldError('username-input', 'username-error', t('username_err'));
      usernameInput.focus();
      return;
    }
    setFieldError('username-input', 'username-error', '');
    chrome.tabs.create({ url: safeUrl });
  }

  document.getElementById('btn-find-user').addEventListener('click', openUserSearch);
  usernameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      openUserSearch();
    }
  });

  // =========================================================================
  // Tab 2 & Tab 3 Controls
  // =========================================================================
  const clearBtn = document.getElementById('btn-clear-history');
  clearBtn.addEventListener('click', async () => {
    if (!clearHistoryArmed) {
      clearHistoryArmed = true;
      clearBtn.textContent = t('history_clear_confirm');
      clearTimeout(clearHistoryResetTimer);
      clearHistoryResetTimer = setTimeout(() => {
        clearHistoryArmed = false;
        clearBtn.textContent = t('history_clear');
      }, 4000);
      return;
    }
    clearHistoryArmed = false;
    clearTimeout(clearHistoryResetTimer);
    clearBtn.textContent = t('history_clear');
    await sendMsg({ type: 'CLEAR_HISTORY' });
    showToast(t('toast_history_cleared'));
    refreshAll();
  });

  document.getElementById('select-language').addEventListener('change', async (e) => {
    const language = e.target.value;
    const resp = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { language } });
    if (resp && resp.ok) {
      applyStaticTranslations(resp.resolvedLang || I18n.resolveLanguage(language));
      await refreshAll();
      // Re-run inspector in the newly selected language if a result is currently displayed
      if (lastInspectData && inspectInput.value.trim()) {
        runInspector();
      }
    }
  });

  document.getElementById('toggle-master').addEventListener('change', async (e) => {
    await sendMsg({ type: 'UPDATE_SETTINGS', patch: { enabled: e.target.checked } });
    refreshAll();
  });

  document.getElementById('toggle-layer1').addEventListener('change', async (e) => {
    const r = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { layer1Enabled: e.target.checked } });
    if (r.ok && r.settings) updateShieldStatus(r.settings);
  });

  document.getElementById('toggle-layer2').addEventListener('change', async (e) => {
    const r = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { layer2Enabled: e.target.checked } });
    if (r.ok && r.settings) updateShieldStatus(r.settings);
  });

  document.getElementById('toggle-layer3').addEventListener('change', async (e) => {
    const r = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { layer3Enabled: e.target.checked } });
    if (r.ok && r.settings) updateShieldStatus(r.settings);
  });

  document.getElementById('toggle-direct-app').addEventListener('change', async (e) => {
    await sendMsg({ type: 'UPDATE_SETTINGS', patch: { directAppLaunchEnabled: e.target.checked } });
  });

  document.getElementById('toggle-community').addEventListener('change', async (e) => {
    await sendMsg({ type: 'UPDATE_SETTINGS', patch: { communitySyncEnabled: e.target.checked } });
  });

  document.getElementById('btn-sync-now').addEventListener('click', async () => {
    const btn = document.getElementById('btn-sync-now');
    btn.disabled = true;
    btn.textContent = t('community_sync_loading');
    const resp = await sendMsg({ type: 'SYNC_COMMUNITY_LIST' });
    btn.disabled = false;
    btn.textContent = t('community_sync_btn');
    if (resp && resp.ok && resp.communityMeta && resp.communityMeta.totalCount > 0) {
      showToast(t('toast_sync_ok', { count: formatNumber(resp.communityMeta.totalCount) }));
    } else {
      showToast(t('toast_sync_fail'));
    }
    refreshAll();
  });

  document.getElementById('btn-add-feed').addEventListener('click', async () => {
    const inp = document.getElementById('custom-feed-input');
    const url = inp.value.trim();
    if (!url) return;
    showToast(t('toast_feed_loading'));
    const resp = await sendMsg({ type: 'ADD_CUSTOM_FEED', url });
    if (resp.ok) {
      inp.value = '';
      showToast(t('toast_feed_added'));
      refreshAll();
    } else {
      showToast(resp.error || t('toast_invalid_feed'));
    }
  });

  document.getElementById('btn-add-bl').addEventListener('click', async () => {
    const inp = document.getElementById('blacklist-input');
    const resp = await sendMsg({ type: 'ADD_CUSTOM_BLACKLIST', domain: inp.value });
    if (resp.ok) {
      inp.value = '';
      showToast(t('toast_bl_added'));
      refreshAll();
    } else {
      showToast(resp.error || t('toast_invalid_domain'));
    }
  });

  document.getElementById('btn-add-wl').addEventListener('click', async () => {
    const inp = document.getElementById('whitelist-input');
    const resp = await sendMsg({ type: 'ADD_CUSTOM_WHITELIST', domain: inp.value });
    if (resp.ok) {
      inp.value = '';
      showToast(t('toast_wl_added'));
      refreshAll();
    } else {
      showToast(resp.error || t('toast_invalid_domain'));
    }
  });

  // Apply initial auto-detected locale immediately before async GET_STATE returns
  applyStaticTranslations(currentLang);
  refreshAll();
})();
