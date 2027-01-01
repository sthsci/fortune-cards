// Everything the page says outside the cards, in both languages, and which of the two is on.
'use strict';
let LANG = (() => {
  const ok = l => l === 'en' || l === 'zh', q = new URLSearchParams(location.search).get('lang'); if (ok(q)) return q;
  try { const s = localStorage.getItem('lang'); if (ok(s)) return s; } catch { }
  return (navigator.languages?.length ? [...navigator.languages] : [navigator.language || 'zh']).some(l => /^zh/i.test(l)) ? 'zh' : 'en';
})();
const WORDS = {
  zh: {
    cells: '細胞', atoms: '原子', genes: '基因', side: '側面', sky: (s, p) => `日在${Astro.SIGNS[s]}　${Astro.PHASES[p]}`,
    title: '適者生籤', nth: i => `第${CJKNUM(i + 1)}籤`, sticks: n => `${CJKNUM(n)}支`,
    ask: [
      ['最近缺什麼？', ['睡眠', '靈感', '力氣', '人陪', '一頓好飯']],
      ['週末想怎麼過？', ['躺著', '出門', '見朋友', '補進度', '吃']],
      ['今年想多一點？', ['耐心', '膽子', '好奇', '熱鬧', '口福']],
    ],
    noName: '還沒寫名字。', noDay: '還沒選生日。', badDay: '生日好像不對。',
    tube: ['心裡想一件事', '想好了就搖。', '搖'], stick: [, '是不是這支，擲筊問一問。', '擲筊'], yes: ['聖杯', '就是這支。', '看籤'], laugh: ['笑杯', '筊笑了笑，沒說話。', '再擲'], no: ['陰杯', '這支不是你的。', '重搖'],
    who: (n, t) => `${n}，${t}`, front: '翻回正面', back: '看背面', png: '存圖片', pngBack: '存背面', again: '再求一支', mine: '我也求一支',
    stop: '。', and: '；', turn: '可以拖著轉。', wrong: '哪裡寫錯了？', alt: d => `${d.t}。${d.a}，${d.b}。宜${d.yi}，忌${d.ji}。`,
    noPic: '圖沒有載入，再看一次試試。', saved: '存好了。', notSaved: '沒有存成，再試一次。', gif: p => `動圖 ${p}%`, hold: '稍等。', copied: '連結複製好了。', copyHere: '從這裡複製。', file: '適者生籤', fileBack: '背',
    share: d => `我抽到「${d.t}」：${d.a}，${d.b}。`, press: '長按圖片，就能存下來或傳給朋友。', pick: '想分享到哪裡？', weibo: '微博',
  },
  en: {
    cells: 'cells', atoms: 'atoms', genes: 'genes', side: 'sides', sky: (s, p) => `Sun in ${['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'][s]}　${['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full moon', 'waning gibbous', 'last quarter', 'waning crescent'][p]}`,
    title: '適者生籤 · Survival of the Luckiest', nth: i => `No. ${i + 1}`, sticks: n => `${n} sticks`,
    ask: [
      ['What are you short of lately?', ['Sleep', 'Ideas', 'Energy', 'Company', 'A good meal']],
      ['How would you spend the weekend?', ['Lying down', 'Going out', 'Seeing friends', 'Catching up on work', 'Eating']],
      ['What would you like more of this year?', ['Patience', 'Courage', 'Curiosity', 'Good company', 'Good food']],
    ],
    noName: 'Please add a name.', noDay: 'Please pick a birthday.', badDay: 'That birthday doesn’t look right.',
    tube: ['Think of something', 'Ready? Give it a shake.', 'Shake'], stick: [, 'Is this the one? Toss the blocks and ask.', 'Toss'], yes: ['It’s a yes', 'This one is yours.', 'See my card'], laugh: ['A laugh', 'The blocks laughed and wouldn’t say.', 'Toss again'], no: ['It’s a no', 'This one isn’t yours.', 'Shake again'],
    who: (n, t) => `${n}, ${t}`, front: 'See the front', back: 'See the back', png: 'Save image', pngBack: 'Save the back', again: 'Draw another', mine: 'Draw one too',
    stop: '. ', and: '; ', turn: 'Drag it to turn it. ', wrong: 'Spotted a mistake?', alt: (d, e) => `${d.t}, ${e[0]}. ${e[1]} Do: ${e[2]}. Don’t: ${e[3]}.`,
    noPic: 'The picture didn’t load. Try Watch again.', saved: 'Saved.', notSaved: 'That didn’t save. Try once more.', gif: p => `GIF ${p}%`, hold: 'One moment.', copied: 'Link copied.', copyHere: 'Copy it from here.', file: 'fortune-stick', fileBack: 'back',
    share: (d, e) => `I drew 「${d.t}」, ${e[0]}: ${e[1]}`, press: 'Press and hold the picture to save it or send it to a friend.', pick: 'Where would you like to share it?', weibo: 'Weibo',
  },
};
const W = () => WORDS[LANG], nth = i => W().nth(i), english = d => LANG === 'en' ? EN[d.set + (d.i + 1)] : null;
