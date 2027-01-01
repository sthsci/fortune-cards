// Marks every script and stylesheet link in index.html with a short hash of the file, so a browser never mixes a new page with
// an old script it still has in its cache. Run from the project folder after changing any .js or .css: node scripts/stamp.mjs
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const was = fs.readFileSync('index.html', 'utf8');
const now = was.replace(/(src|href)="([\w./-]+\.(?:js|css))(?:\?v=\w+)?"/g, (_, a, f) => `${a}="${f}?v=${createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 8)}"`);
fs.writeFileSync('index.html', now);
console.log((now.match(/\?v=/g) || []).length, 'links stamped');
