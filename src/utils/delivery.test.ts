import { WORK_DIAGRAMS } from './architectureDiagrams';
import assert from 'node:assert/strict';
import test from 'node:test';
import { deliverLead } from './deliverLead';
import { en } from '../content/en';
import { bn } from '../content/bn';
import { INITIAL_BLOG_POSTS } from './blogLogic';

const sample = { name: 'Sample', contact: 'test@example.invalid', need: 'Sample order', lang: 'en' as const };
const accepted = async () => Response.json({ ok: true, notified: true });
const fail = async (): Promise<never> => { throw new Error('offline'); };
const stall = () => new Promise<never>(() => {});
test('email succeeds independently of database failure', async () => {
  assert.deepEqual(await deliverLead(sample, { save: fail, send: accepted }), { saved: false, notified: true });
});
test('database succeeds independently of mail failure', async () => {
  assert.deepEqual(await deliverLead(sample, { save: async () => true, send: fail }), { saved: true, notified: false });
});
test('dual-channel delivery confirms both Firestore save and email notification together', async () => {
  assert.deepEqual(await deliverLead(sample, { save: async () => true, send: accepted }), { saved: true, notified: true });
});
test('a hanging provider cannot hide another acknowledgement', async () => {
  assert.deepEqual(await deliverLead(sample, { save: stall, send: accepted, timeoutMs: 25 }), { saved: false, notified: true });
  assert.deepEqual(await deliverLead(sample, { save: async () => true, send: stall, timeoutMs: 25 }), { saved: true, notified: false });
});
test('rejects missing, malformed, negative and unsuccessful acknowledgements', async () => {
  for (const response of [Response.json({ notified: true }), Response.json({ ok: true, notified: false }),
    Response.json({ ok: true, notified: true }, { status: 500 }), new Response('html')]) {
    assert.deepEqual(await deliverLead(sample, { save: fail, send: async () => response }), { saved: false, notified: false });
  }
});
test('honeypot suppresses both writes', async () => {
  let attempts = 0;
  const log = async (): Promise<never> => { attempts++; throw new Error(); };
  await deliverLead({ ...sample, website: 'spam' }, { save: log, send: log });
  assert.equal(attempts, 0);
});
test('bilingual launch copy keeps sample labels and supported offers', () => {
  for (const locale of [en, bn]) {
    assert.match(locale.hero.primaryCta, /15|১৫/);
    assert.match(locale.work.cases.find(item => item.slug === 'shonchoy')!.tag, /sample|নমুনা/i);
    assert.equal(locale.services.pillars.length, 6);
    assert.doesNotMatch(JSON.stringify([locale, INITIAL_BLOG_POSTS, WORK_DIAGRAMS]),
      /discount|ডিসকাউন্ট|first 10 clients|প্রথম ১০ জন|60fps|৬০fps|in ~5 mins|no cookies/i);
  }
});
