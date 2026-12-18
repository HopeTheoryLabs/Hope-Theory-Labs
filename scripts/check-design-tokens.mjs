import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const stylesDir = path.join(root, 'src/styles');
const cssFiles = [path.join(root, 'src/index.css')];

if (fs.existsSync(stylesDir)) {
  for (const file of fs.readdirSync(stylesDir).sort()) {
    if (file.endsWith('.css')) {
      cssFiles.push(path.join(stylesDir, file));
    }
  }
}

const css = cssFiles.map((file) => fs.readFileSync(file, 'utf8')).join('\n');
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
console.log(
  `[check-design-tokens] OK — all core design tokens and Bangla typography rules present across ${cssFiles.length} CSS files.`,
);
