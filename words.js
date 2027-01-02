// Everything the page says outside the cards, in its three languages, and which of them is on.
'use strict';
let LANG = (() => {
  const ok = l => /^(zh|en|fr)$/.test(l), q = new URLSearchParams(location.search).get('lang'); if (ok(q)) return q;
  try { const s = localStorage.getItem('lang'); if (ok(s)) return s; } catch { }
  const all = (navigator.languages?.length ? [...navigator.languages] : [navigator.language || 'zh']).map(l => l.slice(0, 2).toLowerCase()); return all.includes('zh') ? 'zh' : all.find(l => l === 'fr' || l === 'en') || 'en';
})();
const WORDS = {
  zh: {
    cells: '細胞', atoms: '原子', genes: '基因', side: '側面', dos: ['宜', '忌'], sky: (s, p) => `日在${Astro.SIGNS[s]}　${Astro.PHASES[p]}`,
    title: '適者生籤', nth: i => `第${CJKNUM(i + 1)}籤`,
    ask: [
      ['最近缺什麼？', ['睡眠', '靈感', '力氣', '人陪', '一頓好飯']],
      ['週末想怎麼過？', ['躺著', '出門', '見朋友', '補進度', '吃']],
      ['今年想多一點？', ['耐心', '膽子', '好奇', '熱鬧', '口福']],
    ],
    noName: '還沒寫名字。', noDay: '還沒選生日。', badDay: '生日好像不對。',
    home: ['', '', '求一支籤'], tube: ['心裡想一件事', '想好了就搖。', '搖'], stick: [, '是不是這支，擲筊問一問。', '擲筊'], yes: ['聖杯', '就是這支。', '看籤'], laugh: ['笑杯', '筊笑了笑，沒說話。', '再擲'], no: ['陰杯', '這支不是你的。', '重搖'],
    who: (n, t) => `${n}，${t}`, front: '翻回正面', back: '看背面', png: '存圖片', pngBack: '存背面', again: '再求一支', mine: '我也求一支',
    stop: '。', and: '；', turn: '可以拖著轉。', wrong: '哪裡寫錯了？', alt: d => `${d.t}。${d.a}，${d.b}。宜${d.yi}，忌${d.ji}。`,
    noPic: '圖沒有載入，再看一次試試。', saved: '存好了。', notSaved: '沒有存成，再試一次。', gif: p => `動圖 ${p}%`, hold: '稍等。', copied: '連結複製好了。', copyHere: '從這裡複製。', file: '適者生籤', fileBack: '背',
    share: d => `我抽到「${d.t}」：${d.a}，${d.b}。`, press: '長按圖片，就能存下來或傳給朋友。', pick: '想分享到哪裡？', weibo: '微博',
    kinds: { card: '卡片', story: '限時動態', film: '影片' }, named: '寫上名字', film: p => `影片 ${p}%`, notMade: '沒有做成，再試一次。', notSent: '沒有送出去。先存下來，再從那個 App 裡選。',
    igPhone: '文字和連結複製好了。選 Instagram，再貼上。', igDesk: '存好了，文字也複製了。到 Instagram 按「建立」，選這個檔案。',
    reddit: d => `適者生籤：用蛋白質結構、細胞資料和反應擴散方程式長出來的籤。我抽到「${d.t}」。`,
  },
  en: {
    cells: 'cells', atoms: 'atoms', genes: 'genes', side: 'sides', dos: ['Do', 'Don’t'], sky: (s, p) => `Sun in ${['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'][s]}　${['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full moon', 'waning gibbous', 'last quarter', 'waning crescent'][p]}`,
    title: '適者生籤 · Survival of the Luckiest', nth: i => `No. ${i + 1}`,
    ask: [
      ['What are you short of lately?', ['Sleep', 'Ideas', 'Energy', 'Company', 'A good meal']],
      ['How would you spend the weekend?', ['Lying down', 'Going out', 'Seeing friends', 'Catching up on work', 'Eating']],
      ['What would you like more of this year?', ['Patience', 'Courage', 'Curiosity', 'Good company', 'Good food']],
    ],
    noName: 'Please add a name.', noDay: 'Please pick a birthday.', badDay: 'That birthday doesn’t look right.',
    home: ['', '', 'Draw a stick'], tube: ['Think of something', 'Ready? Give it a shake.', 'Shake'], stick: [, 'Is this the one? Toss the blocks and ask.', 'Toss'], yes: ['It’s a yes', 'This one is yours.', 'See my card'], laugh: ['A laugh', 'The blocks laughed and wouldn’t say.', 'Toss again'], no: ['It’s a no', 'This one isn’t yours.', 'Shake again'],
    who: (n, t) => `${n}: ${t}`, front: 'See the front', back: 'See the back', png: 'Save image', pngBack: 'Save the back', again: 'Draw another', mine: 'Draw one too',
    stop: '. ', and: '; ', turn: 'Drag it to turn it. ', wrong: 'Spotted a mistake?', alt: (d, e) => `${e[0]}, ${d.t}. ${e[1]} Do: ${e[2]}. Don’t: ${e[3]}.`,
    noPic: 'The picture didn’t load. Try Watch again.', saved: 'Saved.', notSaved: 'That didn’t save. Try once more.', gif: p => `GIF ${p}%`, hold: 'One moment.', copied: 'Link copied.', copyHere: 'Copy it from here.', file: 'fortune-stick', fileBack: 'back',
    share: (d, e) => `I drew “${e[0]}” (${d.t}): ${e[1]}`, press: 'Press and hold the picture to save it or send it to a friend.', pick: 'Where would you like to share it?', weibo: 'Weibo',
    kinds: { card: 'Card', story: 'Story', film: 'Video' }, named: 'Show the name', film: p => `Video ${p}%`, notMade: 'That didn’t work. Try once more.', notSent: 'That didn’t send. Save it first, then choose it in the app.',
    igPhone: 'Caption and link copied. Choose Instagram, then paste them in.', igDesk: 'Saved, and the caption is copied. On Instagram, press Create and choose the file.',
    reddit: (d, e) => `Fortune sticks grown from protein structures, cell data and pattern equations. I drew “${e[0]}” (${d.t}).`,
    zi: (z, m, how) => `The character is ${z}, “${m}”, in seal script, a style of writing more than two thousand years old. ${how}`,
    how: {
      r: 'A computer model draws it: two chemicals spread, meet and react until they settle into a pattern.',
      t: 'A computer model draws it: one chemical switches itself on, and another, which spreads faster, holds it back. Stripes and spots are what is left.',
      c: 'A computer model draws it: every small polygon is a cell, pushed and pulled by its neighbours until the sheet settles.',
    },
  },
  fr: {
    cells: 'cellules', atoms: 'atomes', genes: 'gènes', side: 'côtés', dos: ['Oui', 'Non'], sky: (s, p) => `Soleil en ${['Bélier', 'Taureau', 'Gémeaux', 'Cancer', 'Lion', 'Vierge', 'Balance', 'Scorpion', 'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'][s]}　${['nouvelle lune', 'premier croissant', 'premier quartier', 'lune croissante', 'pleine lune', 'lune décroissante', 'dernier quartier', 'dernier croissant'][p]}`,
    sets: { p: 'Protéine', n: 'Acide nucléique', r: 'Réaction–diffusion', c: 'Modèle de vertex', g: 'Nanomatériaux', u: 'Cellule unique', t: 'Motif de Turing' },
    title: '適者生籤 · La survie du plus chanceux', nth: i => `n° ${i + 1}`,
    ask: [
      ['Qu’est-ce qui te manque en ce moment ?', ['Le sommeil', 'Les idées', 'L’énergie', 'La compagnie', 'Un bon repas']],
      ['Ton week-end idéal ?', ['Au lit', 'Dehors', 'Avec des amis', 'À rattraper le travail', 'À table']],
      ['Et cette année, un peu plus de quoi ?', ['Patience', 'Courage', 'Curiosité', 'Bonne compagnie', 'Bonne cuisine']],
    ],
    noName: 'Il manque un nom.', noDay: 'Il manque la date de naissance.', badDay: 'Cette date a l’air fausse.',
    home: ['', '', 'Tire un bâtonnet'], tube: ['Pense à quelque chose', 'Ça y est ? Secoue.', 'Secouer'], stick: [, 'Est-ce le bon ? Lance les blocs pour le savoir.', 'Lancer'], yes: ['C’est oui', 'Celui-ci est pour toi.', 'Voir ma carte'], laugh: ['Un rire', 'Les blocs ont ri, sans répondre.', 'Relancer'], no: ['C’est non', 'Celui-ci n’est pas pour toi.', 'Secouer encore'],
    who: (n, t) => `${n} : ${t}`, front: 'Voir le recto', back: 'Voir le verso', png: 'Garder l’image', pngBack: 'Garder le verso', again: 'Un autre', mine: 'Tirer le mien',
    stop: '. ', and: ' ; ', turn: 'Fais-la glisser pour la tourner. ', wrong: 'Une erreur ?', alt: (d, e) => `${e[0]}, ${d.t}. ${e[1]} Oui : ${e[2]}. Non : ${e[3]}.`,
    noPic: 'L’image n’est pas arrivée. Essaie « Revoir ».', saved: 'C’est enregistré.', notSaved: 'Ça n’a pas marché. Essaie encore.', gif: p => `GIF ${p} %`, hold: 'Un instant.', copied: 'Lien copié.', copyHere: 'Copie-le ici.', file: 'batonnet', fileBack: 'verso',
    share: (d, e) => `J’ai tiré « ${e[0]} » (${d.t}) : ${e[1]}`, press: 'Appuie longuement sur l’image pour la garder ou l’envoyer.', pick: 'Où veux-tu la partager ?', weibo: 'Weibo',
    kinds: { card: 'Carte', story: 'Story', film: 'Vidéo' }, named: 'Afficher le nom', film: p => `Vidéo ${p} %`, notMade: 'Ça n’a pas marché. Essaie encore.', notSent: 'L’envoi n’a pas marché. Enregistre-la d’abord, puis choisis-la dans l’appli.',
    igPhone: 'Texte et lien copiés. Choisis Instagram, puis colle-les.', igDesk: 'C’est enregistré, et le texte est copié. Sur Instagram, clique sur Créer et choisis le fichier.',
    reddit: (d, e) => `Des bâtonnets de bonne aventure nés de structures de protéines, de données cellulaires et d’équations. J’ai tiré « ${e[0]} » (${d.t}).`,
    zi: (z, m, how) => `Le caractère est ${z}, « ${m} », en écriture sigillaire, un style vieux de plus de deux mille ans. ${how}`,
    how: {
      r: 'C’est un modèle informatique qui le dessine : deux substances se répandent, se rencontrent et réagissent jusqu’à former un motif.',
      t: 'C’est un modèle informatique qui le dessine : une substance s’active elle-même, une autre, qui se répand plus vite, la retient. Il en reste des rayures et des taches.',
      c: 'C’est un modèle informatique qui le dessine : chaque petit polygone est une cellule, poussée et tirée par ses voisines jusqu’à ce que le tissu se pose.',
    },
  },
};
// spaces before : ; ! ? and inside « » must not break in French
for (const o of [WORDS.fr]) for (const k in o) { const v = o[k], f = x => typeof x === 'string' ? nbsp(x) : x; o[k] = typeof v === 'string' ? f(v) : Array.isArray(v) ? v.map(x => Array.isArray(x) ? x.map(y => Array.isArray(y) ? y.map(f) : f(y)) : f(x)) : typeof v === 'function' ? (...a) => f(v(...a)) : Object.fromEntries(Object.entries(v).map(([q, x]) => [q, f(x)])); }
// the card's own words in a language other than Chinese, or null; what is drawn, and the name of its series
const TEXTS = { en: EN, fr: FR };
const W = () => WORDS[LANG], nth = i => W().nth(i), latin = d => TEXTS[LANG]?.[d.set + (d.i + 1)] || null, called = d => (LANG === 'fr' && FRNAME[d.set]?.[d.i]) || d.en || d.what, series = s => W().sets?.[s.id] || s.name;
