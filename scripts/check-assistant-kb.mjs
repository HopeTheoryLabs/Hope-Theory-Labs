import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const files = [
  'src/content/en.ts',
  'src/content/bn.ts',
  'src/lib/assistant/kb.ts',
];

const EXPECTED_PRICES = ['৳10,000', '৳15,000', '৳25,000', '৳45,000'];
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
}

if (failures > 0) {
  process.exit(1);
}
console.log('[check-assistant-kb] OK — all taka price figures match approved catalog.');
