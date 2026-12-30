// 牌と札の絵（すべてSVGで描画。画像ファイルは不要）
const Art = (() => {
  const each = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const MIN = `font-family="'Shippori Mincho B1','Hiragino Mincho ProN','Yu Mincho',serif" font-weight="800" text-anchor="middle"`;

  // ---------- 麻雀牌 60×80 ----------
  const B = '#1f4f8f', G = '#1d7a48', R = '#c8261d', K = '#22201e';
  const pin = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .68}" fill="#fffdf4"/><circle cx="${x}" cy="${y}" r="${r * .42}" fill="${c}"/>`;
  const PIN = [
    [[30, 40, 21, R]], [[30, 22, 12, G], [30, 58, 12, B]], [[15, 18, 10, B], [30, 40, 10, R], [45, 62, 10, G]],
    [[17, 22, 11, B], [43, 22, 11, G], [17, 58, 11, G], [43, 58, 11, B]],
    [[15, 18, 10, B], [45, 18, 10, G], [30, 40, 10, R], [15, 62, 10, G], [45, 62, 10, B]],
    [[18, 16, 10, G], [42, 16, 10, G], [18, 41, 10, R], [42, 41, 10, R], [18, 64, 10, R], [42, 64, 10, R]],
    [[13, 13, 7.5, G], [30, 20, 7.5, G], [47, 27, 7.5, G], [18, 47, 8.5, R], [42, 47, 8.5, R], [18, 67, 8.5, R], [42, 67, 8.5, R]],
    [...[13, 31, 49, 67].flatMap(y => [[19, y, 8, B], [41, y, 8, B]])],
    [...[[15, G], [40, R], [65, B]].flatMap(([y, c]) => [[12, y, 8, c], [30, y, 8, c], [48, y, 8, c]])]];
  const bar = (x, y, h, c, a = 0) => `<g transform="rotate(${a} ${x} ${y})"><rect x="${x - 3.4}" y="${y - h / 2}" width="6.8" height="${h}" rx="3.2" fill="${c}"/><rect x="${x - 4.3}" y="${y - 2}" width="8.6" height="4" rx="2" fill="${c}"/><rect x="${x - .8}" y="${y - h / 2 + 3}" width="1.6" height="${h - 6}" rx=".8" fill="#fffdf4" opacity=".7"/></g>`;
  const SOU = {
    2: [[30, 22, 28, G], [30, 58, 28, B]], 3: [[30, 22, 28, G], [16, 58, 28, B], [44, 58, 28, B]],
    4: [[17, 22, 28, G], [43, 22, 28, B], [17, 58, 28, B], [43, 58, 28, G]],
    5: [[13, 22, 28, G], [47, 22, 28, B], [30, 40, 28, R], [13, 58, 28, B], [47, 58, 28, G]],
    6: [[13, 22, 28, G], [30, 22, 28, G], [47, 22, 28, G], [13, 58, 28, B], [30, 58, 28, B], [47, 58, 28, B]],
    7: [[30, 14, 19, R], ...[[37, G], [61, B]].flatMap(([y, c]) => [[13, y, 21, c], [30, y, 21, c], [47, y, 21, c]])],
    8: [[11, 21, 28, G], [23, 21, 26, G, 28], [37, 21, 26, G, -28], [49, 21, 28, G], [11, 59, 28, B], [23, 59, 26, B, -28], [37, 59, 26, B, 28], [49, 59, 28, B]],
    9: [[16, G], [40, R], [64, B]].flatMap(([y, c]) => [[13, y, 21, c], [30, y, 21, c], [47, y, 21, c]]) };
  const bird = `<path d="M44 74C30 66 15 58 15 40c0-10 7-16 15-16 9 0 13 8 12 17-1 12 0 22 2 33z" fill="${G}"/><path d="M40 72c-9-9-15-20-12-34 9 4 12 18 12 34z" fill="${B}"/><circle cx="27" cy="19" r="9.5" fill="${G}"/><path d="M18 18l-9 4 10 3z" fill="#d99a1c"/><circle cx="24.500" cy="17.500" r="2.300" fill="#fff"/><circle cx="24.500" cy="17.500" r="1.200" fill="${K}"/><path d="M29 11c0-6 4-7 4-7s0 4-1 7zM33 13c3-5 7-4 7-4s-3 3-5 6z" fill="${R}"/><path d="M27 62v12M22 74h10" stroke="${R}" stroke-width="2.500" fill="none"/>`;
  function face(k, red) {
    if (k < 9) return `<text x="30" y="35" font-size="33" ${MIN} fill="${red ? R : K}">${'一二三四五六七八九'[k]}</text><text x="30" y="71" font-size="33" ${MIN} fill="${R}">萬</text>`;
    if (k < 18) return PIN[k - 9].map(p => pin(p[0], p[1], p[2], red ? R : p[3])).join('');
    if (k === 18) return bird;
    if (k < 27) return SOU[k - 17].map(p => bar(p[0], p[1], p[2], red ? R : p[3], p[4])).join('');
    if (k === 31) return `<rect x="10" y="12" width="40" height="56" rx="3" fill="none" stroke="${B}" stroke-width="2.500"/><rect x="15" y="17" width="30" height="46" rx="2" fill="none" stroke="${B}" stroke-width="1"/>`;
    return `<text x="30" y="57" font-size="47" ${MIN} fill="${k === 32 ? G : k === 33 ? R : K}">${'東南西北 發中'[k - 27]}</text>`;
  }

  // ---------- 花札 60×98 ----------
  const r = '#c42b22', k = '#26221f', y = '#e9b434', w = '#fffaf0', v = '#6a4793', g = '#2f4a3b', cream = '#f4ead0', pk = '#ec9aa0';
  const el = (cx, cy, rx, ry, f, a = 0, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${a ? `transform="rotate(${a} ${cx} ${cy})"` : ''} ${x}/>`;
  const p = (d, f, s = '', sw = 1) => `<path d="${d}" fill="${f || 'none'}" ${s ? `stroke="${s}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"` : ''}/>`;
  const flower = (cx, cy, s, c, mid = y, n = 5, ry = .62) => each(n, i => el(cx, cy - s * .62, s * .42, s * ry * .8, c, 0, `transform="rotate(${i * 360 / n} ${cx} ${cy})"`)) + `<circle cx="${cx}" cy="${cy}" r="${s * .28}" fill="${mid}"/>`;
  const fan = (cx, cy, s) => `<path d="M${cx - s} ${cy}a${s} ${s * .92} 0 0 1 ${2 * s} 0q-${s} ${s * .28}-${2 * s} 0z" fill="${g}"/>` + each(7, i => { const a = Math.PI * (i + 1) / 8; return p(`M${cx} ${cy}L${(cx - Math.cos(a) * s * .86).toFixed(1)} ${(cy - Math.sin(a) * s * .8).toFixed(1)}`, '', '#8fae8a', .8); });
  const leaf = (cx, cy, s, a, c = g) => `<path transform="translate(${cx} ${cy}) rotate(${a}) scale(${s})" d="M0 0C-5-4-5-11 0-16 5-11 5-4 0 0z" fill="${c}"/>`;
  const wist = (x, y0, n) => each(n, i => each(3 - (i > n * .6 ? 1 : 0), j => el(x + (j - (i > n * .6 ? .5 : 1)) * 5, y0 + i * 5.2, 3.2, 2.5, (i + j) % 3 ? v : '#9a7cc0'))) + p(`M${x} ${y0 - 6}V${y0 + n * 5}`, '', g, 1);
  const maple = (cx, cy, s, a = 0, c = r) => `<path transform="translate(${cx} ${cy}) rotate(${a}) scale(${s})" d="M0 9L-1 3-7 6-5 1-10-2-4-3-6-9-1-5 0-12 1-5 6-9 4-3 10-2 5 1 7 6 1 3z" fill="${c}"/>`;
  const mum = (cx, cy, s, c = y) => each(12, i => el(cx, cy - s * .6, s * .17, s * .4, c, 0, `transform="rotate(${i * 30} ${cx} ${cy})"`)) + `<circle cx="${cx}" cy="${cy}" r="${s * .3}" fill="${r}"/>`;
  const iris = (x, y0, c = v) => p(`M${x} ${y0 + 4}V98`, '', g, 1.6) + el(x - 6, y0 + 2, 6.5, 3.6, c, -28) + el(x + 6, y0 + 2, 6.5, 3.6, c, 28) + el(x, y0 - 5, 3.6, 7.5, c) + el(x, y0 + 5, 3.2, 5.5, '#8d6cb8') + el(x, y0 + 3, 1.2, 3, y);
  const peony = (cx, cy, s) => each(8, i => `<circle cx="${cx}" cy="${cy - s * .6}" r="${s * .42}" fill="${r}" transform="rotate(${i * 45} ${cx} ${cy})"/>`) + each(6, i => `<circle cx="${cx}" cy="${cy - s * .3}" r="${s * .32}" fill="#e2564c" transform="rotate(${i * 60 + 20} ${cx} ${cy})"/>`) + `<circle cx="${cx}" cy="${cy}" r="${s * .24}" fill="${y}"/>`;
  const hagi = (x0, d, n = 9) => { let s = p(`M${x0} 98Q${x0 + d * .2} 50 ${x0 + d} 16`, '', k, 1.3); return s + each(n, i => { const t = (i + 1) / (n + 1), X = x0 + 2 * t * (1 - t) * d * .2 + t * t * d, Y = 98 * (1 - t) ** 2 + 2 * t * (1 - t) * 50 + t * t * 16; return el(X - 4.5, Y, 4, 2.5, i % 3 ? r : v, -25) + el(X + 4.5, Y - 2, 4, 2.5, i % 3 === 1 ? v : r, 25); }); };
  const hill = `<path d="M0 62Q30 34 60 62V98H0z" fill="${k}"/>` + each(9, i => p(`M${4 + i * 6.5} 98Q${5 + i * 6.3} 74 ${1 + i * 7.4} ${61 - Math.sin((i + .5) / 9 * Math.PI) * 9}`, '', '#7c766c', .8));
  const willow = each(8, i => p(`M${3 + i * 8} -2Q${9 + i * 7} ${24 + (i % 3) * 8} ${2 + i * 8} ${44 + (i * 17 % 26)}`, '', g, 2.6)) + each(8, i => each(4, j => el(5 + i * 8 + (j % 2 ? 3 : -1), 8 + j * 11 + (i * 5 % 8), 1.4, 3.8, '#557a55', j % 2 ? -30 : 30)));
  const kiri = (c = v) => leaf(30, 98, 2.7, 0) + leaf(20, 98, 2.6, -48) + leaf(40, 98, 2.6, 48) + p('M30 96V62M24 96L8 78M36 96L52 78', '', '#86a285', .9) + each(3, i => { const x = 13 + i * 17, h = i === 1 ? 9 : 0; return p(`M${x} 62V${36 - h}`, '', g, 1.2) + each(5, j => el(x + (j % 2 ? 3.6 : -3.6), 58 - j * 5.6 - h * .8, 3.6, 2.7, c, j % 2 ? -25 : 25)) + el(x, 30 - h, 2.6, 3.8, c); });
  const bush = p('M-2 78Q20 60 34 40T62 14', '', k, 4) + p('M34 40Q22 32 14 14', '', k, 2.4);
  const tanz = (c, text) => `<g transform="translate(5 5) rotate(-7 30 50)"><rect x="20" y="15" width="20" height="70" fill="${c}" stroke="${w}" stroke-width="1"/>${text ? [...text].map((t, i) => `<text x="30" y="${(28 + i * (58 / text.length)).toFixed(1)}" font-size="12" ${MIN} fill="${k}">${t}</text>`).join('') : ''}</g>`;
  const birdS = (x, y0, s, body, wing, a = 0) => `<g transform="translate(${x} ${y0}) rotate(${a}) scale(${s})"><path d="M-14 6L-24 12-12 10z" fill="${wing}"/><ellipse rx="13" ry="7.500" fill="${body}"/><path d="M-9-3Q4-16 7 0 0 7-9-3z" fill="${wing}"/><circle cx="13" cy="-6" r="5.500" fill="${body}"/><path d="M17.500-7l7 1.500-7 2z" fill="${y}"/><circle cx="14.500" cy="-7" r="1.200" fill="${k}"/></g>`;
  const cherry = (list) => list.map(([x, y0, s]) => flower(x, y0, s, pk, r)).join('');

  const PLANT = [
    [fan(17, 34, 17) + fan(44, 52, 18) + fan(18, 78, 19) + fan(47, 92, 15), fan(43, 32, 18) + fan(15, 54, 17) + fan(44, 78, 19) + fan(14, 94, 16)],
    [bush + [[16, 20, 9], [38, 34, 10], [18, 58, 9], [50, 18, 8], [44, 66, 9]].map(a => flower(...a, r)).join(''), bush + [[12, 38, 9], [30, 18, 9], [46, 40, 10], [28, 66, 10], [52, 78, 7]].map(a => flower(...a, r)).join('')],
    [p('M-2 90Q24 60 62 40', '', k, 3) + cherry([[14, 22, 12], [40, 16, 12], [28, 42, 13], [50, 44, 11], [12, 62, 12], [38, 68, 13]]), p('M62 92Q34 62-2 44', '', k, 3) + cherry([[46, 20, 12], [20, 18, 12], [32, 44, 13], [10, 44, 10], [48, 66, 12], [20, 70, 13]])],
    [wist(13, 12, 10) + wist(31, 12, 14) + wist(49, 12, 9) + leaf(8, 14, .9, 60) + leaf(54, 14, .9, -60), wist(13, 12, 13) + wist(31, 12, 9) + wist(49, 12, 12) + leaf(22, 14, .9, 40) + leaf(42, 14, .9, -40)],
    [each(6, i => p(`M${6 + i * 10} 98Q${8 + i * 9} 60 ${2 + i * 11} 40L${10 + i * 10} 98z`, g)) + iris(17, 34) + iris(42, 22), each(6, i => p(`M${6 + i * 10} 98Q${8 + i * 9} 62 ${2 + i * 11} 46L${10 + i * 10} 98z`, g)) + iris(20, 20) + iris(44, 40)],
    [leaf(12, 92, 2, -20) + leaf(30, 96, 2, 10) + leaf(50, 90, 2, 28) + leaf(54, 48, 1.6, 60) + leaf(6, 50, 1.6, -60) + peony(30, 38, 20) + peony(44, 74, 12), leaf(14, 40, 1.8, -40) + leaf(48, 40, 1.8, 40) + leaf(12, 96, 1.8, -10) + leaf(48, 96, 1.8, 12) + peony(30, 60, 20) + peony(18, 22, 12)],
    [hagi(12, 14) + hagi(30, 22) + hagi(26, -18) + hagi(48, 4), hagi(10, 26) + hagi(32, -8) + hagi(50, -4) + hagi(40, 16)],
    [`<rect width="60" height="98" fill="#e6dcc2"/>` + hill, `<rect width="60" height="98" fill="#e6dcc2"/>` + `<g transform="matrix(-1 0 0 1 60 0)">${hill}</g>`],
    [p('M30 98Q26 60 34 30M30 90Q14 74 16 56', '', g, 2) + leaf(18, 92, 1.7, -50) + leaf(42, 90, 1.7, 50) + leaf(46, 52, 1.4, 60) + mum(33, 26, 17) + mum(16, 56, 13) + mum(46, 72, 13), p('M30 98Q36 60 24 32M32 88Q46 74 44 54', '', g, 2) + leaf(18, 94, 1.7, -50) + leaf(44, 94, 1.7, 50) + leaf(10, 58, 1.4, -60) + mum(24, 28, 17) + mum(45, 56, 13) + mum(16, 74, 13)],
    [p('M-2 70Q30 60 62 24M20 64Q20 40 8 20', '', k, 2.6) + maple(16, 24, 1.15, -10) + maple(42, 26, 1.3, 15) + maple(28, 50, 1.3, 0) + maple(50, 58, 1.1, 30, '#dc6a2c') + maple(14, 78, 1.2, -20, '#dc6a2c') + maple(38, 80, 1.3, 10), p('M62 72Q30 60-2 26M40 64Q42 40 52 18', '', k, 2.6) + maple(44, 22, 1.15, 10) + maple(18, 28, 1.3, -15) + maple(34, 50, 1.3, 0) + maple(10, 58, 1.1, -30, '#dc6a2c') + maple(46, 78, 1.2, 20, '#dc6a2c') + maple(20, 82, 1.3, -10)],
    [willow, `<rect width="60" height="98" fill="${r}"/>` + p('M0 0H60V26Q44 40 30 28T0 36z', k) + p('M34 20L20 48H32L18 80 48 42H34L46 20z', y) + p('M0 98V78Q16 66 30 78T60 74V98z', k)],
    [kiri(), kiri('#8d6cb8')]];
  const SCENE = {
    0: `<circle cx="44" cy="20" r="14" fill="${r}"/>` + fan(12, 86, 18) + fan(46, 92, 18) + fan(8, 26, 12) + `<path d="M14 62Q18 44 36 48 50 52 46 66 32 76 14 62z" fill="${w}" stroke="${k}"/><path d="M14 62L4 56Q14 50 22 54z" fill="${k}"/>` + p('M40 52Q50 44 42 34 38 28 44 25', '', k, 5) + p('M40 52Q50 44 42 34 38 28 44 25', '', w, 3.4) + `<path d="M46 23l9-2-8 5z" fill="${y}"/><circle cx="44" cy="23" r="3" fill="${r}"/>` + p('M28 70V88M34 70V88', '', k, 1.4),
    4: PLANT[1][0] + birdS(32, 80, .95, '#a8a03a', '#6f6f2a', -8),
    8: cherry([[12, 14, 12], [34, 12, 12], [52, 22, 11], [22, 32, 12], [44, 40, 11], [8, 42, 10]]) + `<path d="M0 54Q30 46 60 54V98H0z" fill="${r}"/>` + each(4, i => `<path d="M${4 + i * 15} 53v45h7v-46z" fill="${i % 2 ? v : w}"/>`) + p('M0 54Q30 46 60 54', '', y, 3) + p('M0 88Q30 82 60 88', '', k, 2),
    12: wist(10, 10, 8) + wist(26, 10, 5) + wist(50, 10, 12) + `<path d="M38 46a12 12 0 1 1-14 16 13 13 0 0 0 14-16z" fill="${r}"/>` + birdS(26, 78, .95, '#7b7468', k, -18),
    16: iris(16, 18) + iris(40, 28) + each(5, i => p(`M${2 + i * 13} 74Q${6 + i * 11} 50 ${2 + i * 13} 36L${8 + i * 12} 74z`, g)) + `<path d="M-2 70L26 62 34 76 62 66V76L32 88 24 73-2 81z" fill="#b98545" stroke="${k}"/>` + p('M8 78V98M29 86V98M50 80V98', '', k, 2.6),
    20: leaf(10, 92, 2, -20) + leaf(50, 92, 2, 24) + peony(30, 72, 20) + [[18, 24, -12], [44, 34, 14]].map(([x, y0, a]) => `<g transform="translate(${x} ${y0}) rotate(${a})">${el(-6, -4, 7, 5, y, 30)}${el(6, -4, 7, 5, y, -30)}${el(-5, 4, 5, 4, v)}${el(5, 4, 5, 4, v)}${el(0, 0, 1.4, 7, k)}</g>`).join(''),
    24: hagi(8, 6, 7) + hagi(30, -4, 7) + hagi(50, 4, 7) + `<path d="M6 80Q8 58 28 58 44 58 48 68L56 74 50 80 44 82 42 92H37L36 84H20L18 92H13L12 84z" fill="${k}"/><path d="M50 78l3-5 1 6z" fill="${w}"/><circle cx="45" cy="70" r="1.500" fill="${y}"/>` + p('M14 66Q26 60 38 62', '', '#8a8174', 1.4),
    28: `<rect width="60" height="98" fill="${r}"/><circle cx="30" cy="33" r="21" fill="${w}"/>` + hill,
    29: `<rect width="60" height="98" fill="#e6dcc2"/>` + [[18, 14], [40, 24], [22, 36]].map(([x, y0]) => p(`M${x - 12} ${y0 - 3}Q${x - 4} ${y0 - 6} ${x} ${y0 + 2} ${x + 5} ${y0 - 6} ${x + 13} ${y0 - 1} ${x + 6} ${y0} ${x + 3} ${y0 + 6} ${x - 2} ${y0 + 8} ${x - 3} ${y0 + 3} ${x - 6} ${y0 - 1} ${x - 12} ${y0 - 3}z`, k)).join('') + hill,
    32: mum(18, 24, 15) + mum(44, 40, 14) + leaf(38, 24, 1.3, 40) + leaf(12, 54, 1.3, -40) + `<path d="M8 62H52Q50 84 34 86V91H42V94H18V91H26V86Q10 84 8 62z" fill="${r}"/>` + el(30, 62, 22, 4.500, y) + `<text x="30" y="81" font-size="14" ${MIN} fill="${w}">寿</text>`,
    36: maple(14, 16, 1.2, -10) + maple(38, 14, 1.2, 12) + maple(52, 34, 1.1, 24, '#dc6a2c') + maple(12, 40, 1, -30, '#dc6a2c') + `<path d="M12 70Q16 58 34 60L38 44 44 40 52 46 46 50 44 68 42 74 43 94H39L37 78H22L20 94H16L15 78z" fill="#b5702f"/>` + p('M42 40Q38 32 42 26M46 40Q48 32 45 27', '', k, 1.6) + each(5, i => `<circle cx="${20 + i * 4.500}" cy="${66 + (i % 2) * 4}" r="1.300" fill="${w}"/>`) + `<circle cx="46" cy="44.500" r="1.200" fill="${k}"/>`,
    40: each(5, i => p(`M${30 + i * 8} -2Q${36 + i * 6} 30 ${32 + i * 8} ${40 + i * 6}`, '', g, 2.6)) + `<path d="M4 38Q24 6 46 32L25 36z" fill="${y}" stroke="${k}"/>` + p('M24 18L27 62', '', k, 1.8) + `<circle cx="22" cy="45" r="5.500" fill="#f0d2b0"/><path d="M16 43q6-8 12 0z" fill="${k}"/><path d="M12 54Q22 48 33 54L38 84H8z" fill="${r}"/><path d="M20 52L30 84H16z" fill="${k}"/>` + p('M0 92Q18 84 34 90T62 86V98H0z', '#4c7fae') + el(48, 84, 6, 3.6, '#4d7a3a') + `<circle cx="52" cy="80.500" r="2" fill="#4d7a3a"/>`,
    41: willow + `<rect y="66" width="60" height="32" fill="${r}"/>` + `<path d="M4 72Q24 60 34 70 46 60 58 62 48 70 42 77L54 90 38 82 28 92 30 79Q18 72 4 72z" fill="${k}"/><path d="M34 71Q40 72 42 77L34 79z" fill="${y}"/>`,
    44: kiri() + `<path d="M2 50Q14 26 30 34 42 18 58 22 50 28 48 38 38 54 22 52 14 60 2 50z" fill="${y}" stroke="${r}" stroke-width="1.200"/>` + p('M20 46Q8 54 4 68M24 49Q16 60 18 72', '', r, 3) + `<circle cx="50" cy="19" r="5" fill="${y}" stroke="${r}"/><path d="M54 18l6 2-6 2z" fill="${k}"/><path d="M48 14q-2-7 4-8 0 5 1 8z" fill="${r}"/><circle cx="51" cy="18" r="1" fill="${k}"/>`,
  };
  const NAME = ['松', '梅', '桜', '藤', '菖蒲', '牡丹', '萩', '坊主', '菊', '紅葉', '雨', '桐'];
  const label = c => { const m = c >> 2, pt = Hanafuda.CARDS[c].pt; return `<g style="opacity:var(--mn,1)"><path d="M0 0H23V28Q23 33 18 33H0z" fill="${k}"/><text x="11.5" y="15" font-size="14" font-family="Zen Maru Gothic,sans-serif" font-weight="700" text-anchor="middle" fill="${y}">${m + 1}</text><text x="11.5" y="28" font-size="${NAME[m].length > 2 ? 7 : NAME[m].length > 1 ? 9.5 : 12}" font-family="Zen Maru Gothic,sans-serif" font-weight="700" text-anchor="middle" fill="${w}">${NAME[m]}</text>${pt ? `<circle cx="47" cy="85" r="11.500" fill="${pt === 20 ? y : w}" stroke="${k}" stroke-width="2"/><text x="47" y="90" font-size="14" font-family="Zen Maru Gothic,sans-serif" font-weight="700" text-anchor="middle" fill="${k}">${pt}</text>` : ''}</g>`; };
  function card(c) {
    const m = c >> 2, i = c % 4, s = Hanafuda.CARDS[c].s; let a;
    if (SCENE[c]) a = SCENE[c];
    else if ('rbs'.includes(s)) a = PLANT[m][0] + tanz(s === 'b' ? '#5a52a3' : '#d8402f', s === 'r' ? (m === 2 ? 'みよしの' : 'あかよろし') : '');
    else if (m === 10) a = PLANT[10][1];
    else a = PLANT[m][i === 3 ? 1 : 0];
    if (m === 11 && i === 3) a = `<rect width="60" height="98" fill="${y}"/>` + a;
    return `<rect width="60" height="98" fill="${cream}"/>${a}${label(c)}<rect x="1" y="1" width="58" height="96" fill="none" stroke="${k}" stroke-width="2.500"/>`;
  }

  const pics = !!window.CARD_ART; // cards/ フォルダに取り込んだ絵を使うか
  const pic = c => pics ? `<image href="cards/${c}.svg" width="60" height="98" preserveAspectRatio="none"/>` : '';
  function install() {
    if (pics) for (let i = 0; i < 48; i++) new Image().src = `cards/${i}.svg`;
    const d = document.createElement('div'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.innerHTML = '<svg>' + each(34, i => `<symbol id="t${i}" viewBox="0 0 60 80">${face(i)}</symbol>`) + [4, 13, 22].map(i => `<symbol id="t${i}r" viewBox="0 0 60 80">${face(i, true)}</symbol>`).join('') + each(48, i => `<symbol id="h${i}" viewBox="0 0 60 98">${pics ? label(i) : card(i)}</symbol>`) + '</svg>';
    document.body.prepend(d);
  }
  const tile = (t, cls = '', attr = '', red = true) => { t |= 0; return `<i class="tile ${cls}" ${attr}><svg viewBox="0 0 60 80"><use href="#t${t >> 2}${red && Mahjong.RED.includes(t) ? 'r' : ''}"/></svg></i>`; };
  const back = (cls = '') => `<i class="tile back ${cls}"></i>`;
  const hana = (c, cls = '', attr = '', tag = 'i') => `<${tag} class="hana ${cls}" data-id="${c | 0}" ${attr}><svg viewBox="0 0 60 98">${pic(c | 0)}<use href="#h${c | 0}"/></svg></${tag}>`;
  return { install, pics, tile, back, hana };
})();
