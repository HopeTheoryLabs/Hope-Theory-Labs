import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const files = [
  'src/content/en.ts',
  'src/content/bn.ts',
  'src/lib/assistant/kb.ts',
];

const EXPECTED_PRICES = ['৳10,000', '৳25,000', '৳45,000'];
const FORBIDDEN_PATTERNS = [
  { label: '15,000', regex: /15[,\s]?000/i },
  { label: '১৫,০০০', regex: /১৫[,\s]?০০০/ },
  { label: 'founding', regex: /\bfounding\b/i },
  { label: 'ফাউন্ডিং', regex: /ফাউন্ডিং/ },
  { label: '/studio', regex: /\/studio\b/i },
  { label: 'Studio Desk', regex: /Studio\s+Desk/i },
  { label: 'Studio Dashboard', regex: /Studio\s+Dashboard/i },
  { label: 'স্টুডিও ড্যাশবোর্ড', regex: /স্টুডিও\s+ড্যাশবোর্ড/ },
];
let failures = 0;

for (const rel of files) {
  const content = fs.readFileSync(path.join(root, rel), 'utf8');
  for (const price of EXPECTED_PRICES) {
    if (!content.includes(price)) {
      console.error(`[check-assistant-kb] Missing expected price ${price} in ${rel}`);
      failures += 1;
    }
  }
  const matches = content.match(/৳\s*[\d,]+/g) || [];
  for (const found of matches) {
    const normalized = found.replace(/\s+/g, '').replace(/,+$/, '');
    if (!EXPECTED_PRICES.includes(normalized)) {
      console.error(`[check-assistant-kb] Unapproved price figure ${found} in ${rel}`);
      failures += 1;
    }
  }
  for (const rule of FORBIDDEN_PATTERNS) {
    if (rule.regex.test(content)) {
      console.error(`[check-assistant-kb] Forbidden term "${rule.label}" found in ${rel}`);
      failures += 1;
    }
  }
}

if (failures > 0) {
  process.exit(1);
}
console.log('[check-assistant-kb] OK — all taka price figures match approved catalog and zero forbidden terms remain.');
