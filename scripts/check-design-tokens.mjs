import fs from 'node:fs';
import path from 'node:path';

const css = fs.readFileSync(path.join(process.cwd(), 'src/index.css'), 'utf8');
const requiredTokens = [
  '--color-gold:',
  '--site-line:',
  '--font-heading:',
  '[data-lang="bn"]',
  'Hind Siliguri',
  '.not-found-section',
  '.blog-admin-bar',
];

let failures = 0;
for (const token of requiredTokens) {
  if (!css.includes(token)) {
    console.error(`[check-design-tokens] Missing required token or selector: ${token}`);
    failures += 1;
  }
}

if (failures > 0) process.exit(1);
console.log('[check-design-tokens] OK — all core design tokens and Bangla typography rules present.');
