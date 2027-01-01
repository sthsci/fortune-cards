// Writes one small page per stick into s/. Chat apps and social networks read its title and picture; a person who opens
// it is taken straight to the card. Run from the project folder: node scripts/pages.mjs
import fs from 'node:fs';
import vm from 'node:vm';
const SITE = 'https://sthsci.github.io/fortune-cards/', c = {};
vm.createContext(c); vm.runInContext(['deck.js', 'en.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';this.S = SETS; this.E = EN;', c);
const safe = t => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
fs.mkdirSync('s', { recursive: true }); let n = 0;
for (const s of c.S) for (const d of s.deck) {
  const id = s.id + (d.i + 1), e = c.E[id], title = safe(`${d.t} · ${e[0]}`), text = safe(`${d.a}，${d.b}。 ${e[1]}`);
  fs.writeFileSync(`s/${id}.html`, `<!DOCTYPE html>
<html lang="zh-Hant">
<meta charset="utf-8">
<title>${title}｜適者生籤</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${text}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="適者生籤 · Survival of the Luckiest">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${text}">
<meta property="og:url" content="${SITE}s/${id}.html">
<meta property="og:image" content="${SITE}s/${id}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="noindex">
<script>location.replace('../' + location.search + (location.hash || '#${id}'))</script>
<p><a href="../">適者生籤</a></p>
</html>
`); n++;
}
console.log(n, 'pages');
