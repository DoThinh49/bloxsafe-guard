(function () {
  'use strict';

  const I18n = window.BloxSafeI18n;
  const params = new URLSearchParams(window.location.search);
  let payload = {
    webUrl: '',
    appUrl: '',
    category: '',
    placeName: '',
    lang: ''
  };

  try {
    const raw = params.get('data');
    if (raw) payload = { ...payload, ...JSON.parse(raw) };
  } catch (_) {}

  const lang = payload.lang === 'vi' || payload.lang === 'en'
    ? payload.lang
    : I18n.resolveLanguage('auto');
  const t = (key, vars) => I18n.t(lang, key, vars);

  document.documentElement.lang = lang;
  document.title = t('launch_page_title');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });

  const statusEl = document.getElementById('launch-status');
  const categoryEl = document.getElementById('launch-category');
  const placeRow = document.getElementById('place-row');
  const placeEl = document.getElementById('launch-place');
  const uriEl = document.getElementById('launch-uri');

  const isValidAppUri = typeof payload.appUrl === 'string' && /^roblox:\/\/[a-zA-Z0-9/_?=&%-]+$/.test(payload.appUrl);
  const isValidWebUrl = typeof payload.webUrl === 'string' && /^https:\/\/([a-z0-9-]+\.)?roblox\.com\//i.test(payload.webUrl);

  categoryEl.textContent = payload.category || (lang === 'en' ? 'Official VIP Server Link' : 'Link Server VIP Chính Chủ');
  if (payload.placeName) {
    placeRow.classList.remove('hidden');
    placeEl.textContent = payload.placeName;
  }
  uriEl.textContent = isValidAppUri ? payload.appUrl : '—';

  function triggerAppLaunch() {
    if (!isValidAppUri) {
      statusEl.textContent = t('launch_status_invalid');
      return;
    }
    statusEl.textContent = t('launch_status_sent');
    window.location.href = payload.appUrl;
  }

  const launchBtn = document.getElementById('btn-launch-app');
  launchBtn.focus();
  launchBtn.addEventListener('click', triggerAppLaunch);

  document.getElementById('btn-open-web').addEventListener('click', () => {
    if (!isValidWebUrl) return;
    chrome.runtime.sendMessage({ type: 'SKIP_APP_LAUNCH_ONCE', url: payload.webUrl }, () => {
      window.location.href = payload.webUrl;
    });
  });

  document.getElementById('btn-copy-uri').addEventListener('click', async () => {
    if (!isValidAppUri) return;
    try {
      await navigator.clipboard.writeText(payload.appUrl);
      statusEl.textContent = t('launch_status_copied');
    } catch (_) {
      statusEl.textContent = t('toast_clipboard_err');
    }
  });

  if (isValidAppUri) {
    setTimeout(triggerAppLaunch, 120);
  }
})();
