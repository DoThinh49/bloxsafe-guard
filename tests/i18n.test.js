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
