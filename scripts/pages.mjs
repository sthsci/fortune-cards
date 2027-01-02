// Writes one small page per stick and language into s/, s/en/ and s/fr/. Chat apps and social networks read its title and picture;
// a person who opens it is taken straight to the card. Run from the project folder: node scripts/pages.mjs
import fs from 'node:fs';
import vm from 'node:vm';
const SITE = 'https://sthsci.github.io/fortune-cards/', c = {};
vm.createContext(c); vm.runInContext(['deck.js', 'en.js', 'fr.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';this.S = SETS; this.T = { en: EN, fr: FR };', c);
const safe = t => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const SIDES = { // folder, page language, name of the site, title and text of one stick
  zh: ['', 'zh-Hant', '適者生籤 · Survival of the Luckiest', (d, e) => `${d.t} · ${e[0]}`, (d, e) => `${d.a}，${d.b}。 ${e[1]}`],
  en: ['en/', 'en', 'Survival of the Luckiest · 適者生籤', (d, e) => `${e[0]} · ${d.t}`, (d, e) => e[1]],
  fr: ['fr/', 'fr', 'La survie du plus chanceux · 適者生籤', (d, e) => `${e[0]} · ${d.t}`, (d, e) => e[1]],
};
let n = 0;
for (const [l, [dir, lang, site, name, words]] of Object.entries(SIDES)) {
  fs.mkdirSync('s/' + dir, { recursive: true }); const up = dir ? '../../' : '../';
  for (const s of c.S) for (const d of s.deck) {
    const id = s.id + (d.i + 1), e = (c.T[l] || c.T.en)[id], title = safe(name(d, e)), text = safe(words(d, e));
    fs.writeFileSync(`s/${dir}${id}.html`, `<!DOCTYPE html>
<html lang="${lang}">
<meta charset="utf-8">
<title>${title}｜適者生籤</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${text}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${site}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${text}">
<meta property="og:url" content="${SITE}s/${dir}${id}.html">
<meta property="og:image" content="${SITE}s/${dir}${id}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="noindex">
<script>location.replace('${up}' + location.search + (location.hash || '#${id}'))</script>
<p><a href="${up}">適者生籤</a></p>
</html>
`); n++;
  }
}
console.log(n, 'pages');
