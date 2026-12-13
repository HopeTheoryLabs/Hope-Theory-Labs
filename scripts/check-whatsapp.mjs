import fs from 'node:fs';
import path from 'node:path';

const CANONICAL_WA = '8801718463471';
const root = path.join(process.cwd(), 'src');
let failures = 0;
let checked = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(entry.name)) {
      const text = fs.readFileSync(full, 'utf8');
      const matches = text.match(/wa\.me\/(\d+)/g) || [];
      for (const m of matches) {
        checked += 1;
        if (!m.endsWith(CANONICAL_WA)) {
          console.error(`[check-whatsapp] Unexpected WhatsApp number "${m}" in ${full}`);
          failures += 1;
        }
      }
    }
  }
}

walk(root);
if (failures > 0 || checked === 0) {
  console.error(`[check-whatsapp] Failed (checked=${checked}, failures=${failures})`);
  process.exit(1);
}
console.log(`[check-whatsapp] OK — ${checked} WhatsApp links verified against ${CANONICAL_WA}.`);
