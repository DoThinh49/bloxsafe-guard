'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const I18n = require('../src/core/i18n.js');
const Detector = require('../src/core/detector.js');

test('resolveLanguage auto-detects Vietnamese vs foreign locales and honors explicit overrides', () => {
  assert.equal(I18n.resolveLanguage('auto', 'vi'), 'vi');
  assert.equal(I18n.resolveLanguage('auto', 'vi-VN'), 'vi');
  assert.equal(I18n.resolveLanguage('auto', 'vi_VN'), 'vi');
  assert.equal(I18n.resolveLanguage('auto', 'en-US'), 'en');
  assert.equal(I18n.resolveLanguage('auto', 'ja-JP'), 'en');
  assert.equal(I18n.resolveLanguage('auto', 'pt-BR'), 'en');
  assert.equal(I18n.resolveLanguage('auto', ''), 'en');

  // Manual overrides ignore browser locale
  assert.equal(I18n.resolveLanguage('vi', 'en-US'), 'vi');
  assert.equal(I18n.resolveLanguage('en', 'vi-VN'), 'en');
});

test('i18n dictionary has 100% key parity between vi and en with working interpolation', () => {
  const viKeys = Object.keys(I18n.MESSAGES.vi).sort();
  const enKeys = Object.keys(I18n.MESSAGES.en).sort();
  assert.deepEqual(viKeys, enKeys, 'vi and en dictionaries must have identical keys');
  assert.ok(viKeys.length >= 40, 'Expected full UI dictionary');

  const enMsg = I18n.t('en', 'toast_domain_blocked', { domain: 'fake.invalid' });
  assert.ok(enMsg.includes('fake.invalid'));
  assert.ok(!/[ăâđêôơư]/i.test(enMsg), `Unexpected Vietnamese chars in EN string: ${enMsg}`);

  const viMsg = I18n.t('vi', 'toast_domain_blocked', { domain: 'fake.invalid' });
  assert.ok(viMsg.includes('fake.invalid'));
});

test('Detector returns clean English titles and reasons when lang="en"', () => {
  const safeRes = Detector.analyzeUrl(
    'https://www.roblox.com/games/2753915549/Blox-Fruits?privateServerLinkCode=1234567890',
    { lang: 'en' }
  );
  assert.equal(safeRes.risk, Detector.RISK.SAFE);
  assert.match(safeRes.title, /Official Blox Fruits VIP Server/i);
  assert.ok(!/[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(safeRes.title));
  assert.ok(!/[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(safeRes.reasons[0].message));

  const scamRes = Detector.analyzeUrl('https://bl0xps.psce.pw/9zsmq7', { lang: 'en' });
  assert.equal(scamRes.risk, Detector.RISK.DANGER);
  assert.ok(!/[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(scamRes.title));
  assert.ok(!/[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(scamRes.reasons[0].message));

  const mdRes = Detector.analyzeUrl(
    '[https://www.roblox.com/share?code=12345678&type=Server](https://evil.invalid/x)',
    { lang: 'en' }
  );
  assert.equal(mdRes.risk, Detector.RISK.DANGER);
  assert.ok(!/[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(mdRes.title));
  assert.ok(!/[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(mdRes.reasons[0].message));
});

test('Layer 3 evaluateDomCloneSignals returns English reasons when lang="en"', () => {
  const res = Detector.evaluateDomCloneSignals({
    hostname: 'fake-login.invalid',
    title: 'Log in to Roblox',
    hasPasswordInput: true,
    hasUsernameInput: true,
    bodyTextSample: 'Log in to Roblox to Join Private Server',
    lang: 'en'
  });
  assert.equal(res.isClone, true);
  assert.ok(res.reasons.length > 0);
  for (const r of res.reasons) {
    assert.ok(!/[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(r), `Unexpected Vietnamese in EN clone reason: ${r}`);
  }
});

test('3-layer trusted bypass controls, extension-active disable note, and v1.0.0 manifest are present in vi & en', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.json'), 'utf8'));
  assert.equal(manifest.version, '1.0.0');

  const requiredKeys = [
    'modal_btn_trust_open',
    'modal_btn_trust_open_confirm',
    'modal_trust_warn',
    'ext_notice_footer',
    'blocked_btn_bypass',
    'clone_btn_ignore'
  ];

  for (const key of requiredKeys) {
    const viVal = I18n.MESSAGES.vi[key];
    const enVal = I18n.MESSAGES.en[key];
    assert.ok(typeof viVal === 'string' && viVal.length > 0, `Missing vi key: ${key}`);
    assert.ok(typeof enVal === 'string' && enVal.length > 0, `Missing en key: ${key}`);
    assert.ok(!/[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(enVal), `Unexpected Vietnamese in EN key ${key}: ${enVal}`);
  }

  assert.match(I18n.MESSAGES.vi.modal_btn_trust_open, /tin tưởng/i);
  assert.match(I18n.MESSAGES.vi.blocked_btn_bypass, /tin tưởng/i);
  assert.match(I18n.MESSAGES.vi.clone_btn_ignore, /tin tưởng/i);
  assert.match(I18n.MESSAGES.vi.ext_notice_footer, /BloxSafe Guard/i);
});

test('Header protection status summary keys exist with vi/en parity and interpolation', () => {
  const keys = ['status_all_on', 'status_partial', 'status_paused'];
  for (const key of keys) {
    const vi = I18n.MESSAGES.vi[key];
    const en = I18n.MESSAGES.en[key];
    assert.ok(typeof vi === 'string' && vi.length > 0, `Missing vi key: ${key}`);
    assert.ok(typeof en === 'string' && en.length > 0, `Missing en key: ${key}`);
    assert.ok(!/[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(en), `Unexpected Vietnamese in EN key ${key}: ${en}`);
  }
  assert.ok(I18n.t('vi', 'status_partial', { active: 2 }).includes('2'));
  assert.ok(I18n.t('en', 'status_partial', { active: 2 }).includes('2'));
});
