import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WHATSAPP_QUICK_MESSAGES,
  buildWhatsAppQuickMessageUrl,
  getDhakaTeamStatus,
} from './whatsappLauncher';

test('getDhakaTeamStatus reports Online during Sun-Thu 09:30-20:00 BST', () => {
  // 2026-12-20 is a Sunday. 05:00 UTC = 11:00 AM BST (Dhaka UTC+6).
  const sundayMorning = new Date('2026-12-20T05:00:00.000Z');
  const status = getDhakaTeamStatus(sundayMorning, 'en');
  assert.equal(status.isOnline, true);
  assert.equal(status.statusLabel, 'Online');
  assert.equal(status.responseEstimate, 'Replies in ~5 mins');
  assert.match(status.detailLabel, /Replies in ~5 mins/);
  assert.equal(status.dayIndex, 0);
  assert.equal(status.dhakaTimeLabel, '11:00 AM BST');

  // Thursday 19:59 BST = 13:59 UTC on 2026-12-24
  const thursdayEvening = new Date('2026-12-24T13:59:00.000Z');
  assert.equal(getDhakaTeamStatus(thursdayEvening, 'en').isOnline, true);

  // Bangla status label and response estimate when online
  const bnStatus = getDhakaTeamStatus(sundayMorning, 'bn');
  assert.equal(bnStatus.isOnline, true);
  assert.equal(bnStatus.statusLabel, 'অনলাইন');
  assert.equal(bnStatus.responseEstimate, '~৫ মিনিটে উত্তর');
  assert.match(bnStatus.detailLabel, /~৫ মিনিটে উত্তর/);
});

test('getDhakaTeamStatus reports Offline after hours and on Fri-Sat weekend in Dhaka', () => {
  // Thursday 20:00 BST = 14:00 UTC on 2026-12-24 (closing boundary)
  const thursdayClosing = new Date('2026-12-24T14:00:00.000Z');
  const closingStatus = getDhakaTeamStatus(thursdayClosing, 'en');
  assert.equal(closingStatus.isOnline, false);
  assert.equal(closingStatus.statusLabel, 'Offline');
  assert.equal(closingStatus.responseEstimate, null);
  assert.equal(closingStatus.dhakaTimeLabel, '8:00 PM BST');

  // Friday 12:00 BST = 06:00 UTC on 2026-12-25 (Bangladesh weekend)
  const fridayNoon = new Date('2026-12-25T06:00:00.000Z');
  const fridayStatus = getDhakaTeamStatus(fridayNoon, 'en');
  assert.equal(fridayStatus.isOnline, false);
  assert.equal(fridayStatus.responseEstimate, null);
  assert.equal(fridayStatus.dayIndex, 5);

  // Saturday 14:00 BST = 08:00 UTC on 2026-12-26 (Bangladesh weekend)
  const saturdayAfternoon = new Date('2026-12-26T08:00:00.000Z');
  assert.equal(getDhakaTeamStatus(saturdayAfternoon, 'bn').statusLabel, 'অফলাইন');
  assert.equal(getDhakaTeamStatus(saturdayAfternoon, 'bn').responseEstimate, null);

  // Sunday 09:29 BST = 03:29 UTC on 2026-12-20 (just before opening)
  const beforeOpen = new Date('2026-12-20T03:29:00.000Z');
  assert.equal(getDhakaTeamStatus(beforeOpen, 'en').isOnline, false);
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
