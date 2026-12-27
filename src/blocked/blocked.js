(function () {
  'use strict';

  const Detector = window.BloxSafeDetector;
  const I18n = window.BloxSafeI18n;
  const params = new URLSearchParams(window.location.search);

  let payload = {
    url: '',
    hostname: '',
    decodedHostname: '',
    title: '',
    reasons: [],
    layer: '',
    redirectChain: [],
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
  document.title = t('blocked_page_title');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });

  const titleEl = document.getElementById('block-title');
  const layerEl = document.getElementById('layer-badge');
  const fakeDomainEl = document.getElementById('fake-domain');
  const defangedUrlEl = document.getElementById('defanged-url');
  const chainSection = document.getElementById('chain-section');
  const chainList = document.getElementById('chain-list');
  const reasonList = document.getElementById('reason-list');
  const feedbackLine = document.getElementById('feedback-line');

  const displayDomain = payload.decodedHostname || payload.hostname || 'N/A';
  const defanged = Detector ? Detector.defangUrl(payload.url) : payload.url;

  titleEl.textContent = payload.title || (lang === 'en' ? 'Fake Roblox / VIP Server link' : 'Link Server VIP / Roblox giả mạo');
  layerEl.textContent = payload.layer || t('layer_2_tab');
  fakeDomainEl.textContent = displayDomain;
  defangedUrlEl.textContent = defanged || '—';

  if (Array.isArray(payload.redirectChain) && payload.redirectChain.length > 1) {
    chainSection.classList.remove('hidden');
    payload.redirectChain.forEach((stepUrl) => {
      const li = document.createElement('li');
      li.textContent = Detector ? Detector.defangUrl(stepUrl) : stepUrl;
      chainList.appendChild(li);
    });
  }

  const fallbackReason = lang === 'en'
    ? 'Destination domain does not match official www.roblox.com.'
    : 'Tên miền đích không khớp với tên miền chính chủ www.roblox.com.';
  const reasons = Array.isArray(payload.reasons) && payload.reasons.length
    ? payload.reasons
    : [fallbackReason];
  reasons.forEach((r) => {
    const li = document.createElement('li');
    li.textContent = typeof r === 'string' ? r : (r.message || '');
    reasonList.appendChild(li);
  });

  const backBtn = document.getElementById('btn-back');
  backBtn.addEventListener('click', () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = 'https://www.roblox.com/';
    }
  });

  document.getElementById('btn-copy-report').addEventListener('click', async () => {
    const reasonLines = reasons.map((r) => `- ${typeof r === 'string' ? r : r.message}`).join('\n');
    let chainLines = '';
    if (Array.isArray(payload.redirectChain) && payload.redirectChain.length > 1) {
      chainLines = `\n• ${t('report_chain')}:\n${payload.redirectChain.map((u, i) => `  ${i + 1}. ${Detector.defangUrl(u)}`).join('\n')}`;
    }
    const text = `${t('report_header')}\n• ${t('report_link')}: ${defanged}\n• ${t('report_domain')}: ${displayDomain}\n• ${t('report_reasons')}:\n${reasonLines}${chainLines}\n${t('report_footer')}`;

    try {
      await navigator.clipboard.writeText(text);
      feedbackLine.textContent = t('toast_copied_report');
    } catch (_) {
      feedbackLine.textContent = t('toast_clipboard_err');
    }
  });

  document.getElementById('btn-add-blacklist').addEventListener('click', () => {
    if (!payload.hostname) return;
    chrome.runtime.sendMessage(
      { type: 'ADD_CUSTOM_BLACKLIST', domain: payload.hostname },
      (resp) => {
        if (resp && resp.ok) {
          feedbackLine.textContent = t('toast_domain_blocked', { domain: payload.hostname });
        } else {
          feedbackLine.textContent = (resp && resp.error) || t('toast_invalid_domain');
        }
      }
    );
  });

  let bypassStep = 0;
  const bypassBtn = document.getElementById('btn-bypass');
  bypassBtn.addEventListener('click', () => {
    if (!payload.url || !/^https?:\/\//i.test(payload.url)) return;
    if (bypassStep === 0) {
      bypassStep = 1;
      bypassBtn.textContent = t('blocked_btn_bypass_confirm');
      feedbackLine.textContent = t('blocked_bypass_warn');
      return;
    }

    chrome.runtime.sendMessage({ type: 'ALLOW_ONCE', hostname: payload.hostname }, () => {
      window.location.href = payload.url;
    });
  });
})();
