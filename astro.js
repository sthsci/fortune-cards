// Birth-sky calculations. Low-precision but real astronomy:
//  Sun and Moon: truncated series after Meeus, "Astronomical Algorithms"
//  Planets: JPL approximate Keplerian elements (Standish), valid 1800-2050
// Everything runs in the visitor's browser; nothing is sent anywhere.
'use strict';
const Astro = (() => {
  const R = Math.PI / 180, mod = (x, m = 360) => ((x % m) + m) % m;
  const sin = d => Math.sin(d * R), cos = d => Math.cos(d * R);
  const jd = ms => ms / 86400000 + 2440587.5;
  const cent = ms => (jd(ms) + 69 / 86400 - 2451545) / 36525; // about TT

  function sun(ms) {
    const T = cent(ms), L = 280.46646 + 36000.76983 * T, M = 357.52911 + 35999.05029 * T;
    const C = (1.914602 - .004817 * T) * sin(M) + .019993 * sin(2 * M) + .000289 * sin(3 * M);
    return mod(L + C - .00569 - .00478 * sin(125.04 - 1934.136 * T));
  }
  function moon(ms) {
    const T = cent(ms);
    const L = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T;
    const M = 357.5291092 + 35999.0502909 * T, N = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T;
    return mod(L + 6.288774 * sin(N) + 1.274027 * sin(2 * D - N) + .658314 * sin(2 * D) + .213618 * sin(2 * N)
      - .185116 * sin(M) - .114332 * sin(2 * F) + .058793 * sin(2 * D - 2 * N) + .057066 * sin(2 * D - M - N)
      + .053322 * sin(2 * D + N) + .045758 * sin(2 * D - M) - .040923 * sin(M - N) - .03472 * sin(D) - .030383 * sin(M + N)
      + .015327 * sin(2 * D - 2 * F) - .012528 * sin(N + 2 * F) + .01098 * sin(N - 2 * F) + .010675 * sin(4 * D - N)
      + .010034 * sin(3 * N) + .008548 * sin(4 * D - 2 * N) - .00478 * sin(125.04 - 1934.136 * T));
  }
  // a, e, I, L, long. perihelion, node, each with its rate per century
  const EL = {
    mercury: [.38709927, .00000037, .20563593, .00001906, 7.00497902, -.00594749, 252.2503235, 149472.67411175, 77.45779628, .16047689, 48.33076593, -.12534081],
    venus: [.72333566, .0000039, .00677672, -.00004107, 3.39467605, -.0007889, 181.9790995, 58517.81538729, 131.60246718, .00268329, 76.67984255, -.27769418],
    earth: [1.00000261, .00000562, .01671123, -.00004392, -.00001531, -.01294668, 100.46457166, 35999.37244981, 102.93768193, .32327364, 0, 0],
    mars: [1.52371034, .00001847, .0933941, .00007882, 1.84969142, -.00813131, -4.55343205, 19140.30268499, -23.94362959, .44441088, 49.55953891, -.29257343],
    jupiter: [5.202887, -.00011607, .04838624, -.00013253, 1.30439695, -.00183714, 34.39644051, 3034.74612775, 14.72847983, .21252668, 100.47390909, .20469106],
    saturn: [9.53667594, -.0012506, .05386179, -.00050991, 2.48599187, .00193609, 49.95424423, 1222.49362201, 92.59887831, -.41897216, 113.66242448, -.28867794]
  };
  function helio(p, T) {
    const q = EL[p], v = i => q[2 * i] + q[2 * i + 1] * T;
    const a = v(0), e = v(1), I = v(2), L = v(3), w = v(4), O = v(5), M = mod(L - w + 180) - 180;
    let E = M + e / R * sin(M);
    for (let i = 0; i < 8; i++) E += (M - (E - e / R * sin(E))) / (1 - e * cos(E));
    const x = a * (cos(E) - e), y = a * Math.sqrt(1 - e * e) * sin(E), o = w - O;
    return [(cos(o) * cos(O) - sin(o) * sin(O) * cos(I)) * x + (-sin(o) * cos(O) - cos(o) * sin(O) * cos(I)) * y,
      (cos(o) * sin(O) + sin(o) * cos(O) * cos(I)) * x + (-sin(o) * sin(O) + cos(o) * cos(O) * cos(I)) * y];
  }
  // geocentric longitude of date (precession added to the J2000 result)
  function planet(p, ms) {
    const T = cent(ms), a = helio(p, T), b = helio('earth', T);
    return mod(Math.atan2(a[1] - b[1], a[0] - b[0]) / R + 1.396971 * T);
  }
  const retro = (p, ms) => mod(planet(p, ms + 43200000) - planet(p, ms - 43200000) + 180) - 180 < 0;

  function ascendant(ms, lat, lon) {
    const d = jd(ms) - 2451545, T = d / 36525, e = 23.43929 - .0130042 * T;
    const th = mod(280.46061837 + 360.98564736629 * d + lon);
    return mod(Math.atan2(cos(th), -(sin(th) * cos(e) + Math.tan(lat * R) * sin(e))) / R);
  }
  // wall-clock time in an IANA zone -> UTC ms (handles historical summer time)
  function toUTC(y, mo, d, h, mi, tz) {
    const want = Date.UTC(y, mo - 1, d, h, mi);
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    const off = t => { const o = {}; f.formatToParts(new Date(t)).forEach(p => o[p.type] = +p.value); return Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute, o.second) - t; };
    let t = want - off(want); return want - off(t);
  }
  // Lunar New Year: the second new moon after the one that opens the winter-solstice month,
  // dated in UTC+8. Solved directly because browsers' built-in Chinese calendar slips a day
  // when the new moon falls close to midnight (1954 and 2027). Holds for 1900-2033; a leap
  // eleventh month breaks the rule in 2034.
  const day8 = ms => Math.floor((ms + 8 * 3600000) / 86400000);
  function root(f, t) { for (let i = 0; i < 12; i++) { const s = mod(f(t) + 180) - 180; t -= s / f.rate * 86400000; } return t; }
  function lunarNewYear(y) {
    const s = ms => sun(ms) - 270; s.rate = .9856;
    const n = ms => moon(ms) - sun(ms); n.rate = 12.19;
    const ws = root(s, Date.UTC(y - 1, 11, 21)), L = 29.53 * 86400000;
    let t = root(n, ws);
    if (day8(t) > day8(ws)) t = root(n, t - L);
    if (day8(root(n, t + L)) <= day8(ws)) t = root(n, t + L);
    return day8(root(n, t + 2 * L)) * 86400000; // that date at 00:00, as a UTC-labelled day
  }
  function animal(y, mo, d) { return mod((Date.UTC(y, mo - 1, d) < lunarNewYear(y) ? y - 1 : y) - 4, 12); }

  const SIGNS = ['牡羊', '金牛', '雙子', '巨蟹', '獅子', '處女', '天秤', '天蠍', '射手', '摩羯', '水瓶', '雙魚'];
  const PHASES = ['新月', '眉月', '上弦月', '盈凸月', '滿月', '虧凸月', '下弦月', '殘月'];
  const TERMS = ['春分', '清明', '穀雨', '立夏', '小滿', '芒種', '夏至', '小暑', '大暑', '立秋', '處暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至', '小寒', '大寒', '立春', '雨水', '驚蟄'];
  const ANIMALS = [...'鼠牛虎兔龍蛇馬羊猴雞狗豬'];

  function sky(b) { // b: {y,m,d, hh, mm, hasTime, tz, lat, lon}
    const ms = toUTC(b.y, b.m, b.d, b.hasTime ? b.hh : 12, b.hasTime ? b.mm : 0, b.tz);
    const S = sun(ms), M = moon(ms), el = mod(M - S);
    const o = { ms, sun: S, moon: M, elong: el, sign: Math.floor(S / 30), phase: Math.floor(mod(el + 22.5) / 45), lit: (1 - cos(el)) / 2,
      term: TERMS[Math.floor(S / 15)], animal: animal(b.y, b.m, b.d), mercuryRetro: retro('mercury', ms) };
    for (const p of ['mercury', 'venus', 'mars', 'jupiter', 'saturn']) o[p] = planet(p, ms);
    if (b.hasTime && b.lat != null) o.asc = ascendant(ms, b.lat, b.lon);
    return o;
  }
  return { sky, sun, moon, planet, retro, ascendant, toUTC, lunarNewYear, animal, SIGNS, PHASES, TERMS, ANIMALS, mod };
})();
if (typeof module !== 'undefined') module.exports = Astro;
