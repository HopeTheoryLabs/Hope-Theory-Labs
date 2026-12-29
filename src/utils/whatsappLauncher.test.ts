import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WHATSAPP_QUICK_MESSAGES,
  buildWhatsAppQuickMessageUrl,
  getDhakaTeamStatus,
} from './whatsappLauncher';

test('Dhaka clock handles day changes without inferring a reply time or presence', () => {
  const day = getDhakaTeamStatus(new Date('2026-12-20T05:00:00Z'), 'en');
  assert.equal(day.dhakaTimeLabel, '11:00 AM UTC+6');
  const night = getDhakaTeamStatus(new Date('2026-12-24T19:01:00Z'), 'bn');
  assert.equal(night.dayIndex, 5);
  assert.equal(night.minutesOfDay, 61);
  assert.equal(night.statusLabel, 'ঢাকার সময়');
  for (const status of [day, night]) {
    assert.doesNotMatch(status.detailLabel, /online|offline|repl|অনলাইন|উত্তর/i);
  }
});

test('WHATSAPP_QUICK_MESSAGES and buildWhatsAppQuickMessageUrl produce canonical wa.me links', () => {
  assert.equal(WHATSAPP_QUICK_MESSAGES.length, 4);
  for (const item of WHATSAPP_QUICK_MESSAGES) {
    assert.ok(item.title.en.length > 5);
    assert.ok(item.title.bn.length > 5);
    const url = buildWhatsAppQuickMessageUrl(item.message);
    assert.ok(url.startsWith('https://wa.me/8801718463471?text='));
    assert.equal(decodeURIComponent(url.split('?text=')[1]), item.message);
  }

  assert.equal(
    buildWhatsAppQuickMessageUrl('   ', 'https://wa.me/8801718463471?text=Hello'),
    'https://wa.me/8801718463471?text=Hello',
  );
  assert.equal(
    buildWhatsAppQuickMessageUrl('', 'https://evil.example.com'),
    'https://wa.me/8801718463471',
  );
});
