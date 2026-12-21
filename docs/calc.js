/* 命術の計算エンジン（すべてブラウザ内で計算。入力はどこにも送らない）
   天文計算：太陽＝VSOP87（Meeus 付録の主要項）、月＝Meeus 47章の主要項、新月＝Meeus 49章、
   惑星＝JPL「Approximate Positions of the Planets」の軌道要素。日本時間（UTC+9）で暦を作る。 */
(function (G) {
'use strict';
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const norm = x => ((x % 360) + 360) % 360;
const nd = x => { x = norm(x); return x > 180 ? x - 360 : x; };
const mod = (a, n) => ((a % n) + n) % n;
const sin = x => Math.sin(x * D2R), cos = x => Math.cos(x * D2R);

/* ---------- 日付と時刻 ---------- */
function jdnOf(y, m, d) {
  const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}
function ymdOf(n) {
  const a = n + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
  const d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
  return { y: 100 * b + d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 };
}
const jdJST = (y, m, d, h = 0, mi = 0) => jdnOf(y, m, d) - 0.5 + (h + mi / 60 - 9) / 24;   // 日本時間 → JD(UT)
const jstDay = jd => Math.floor(jd + 0.5 + 9 / 24);                                          // JD(UT) → 日本の日付の日番号
function jstParts(jd) {
  const x = jd + 0.5 + 9 / 24, n = Math.floor(x); let f = Math.round((x - n) * 1440);
  let dn = n; if (f >= 1440) { f -= 1440; dn++; }
  return Object.assign(ymdOf(dn), { h: Math.floor(f / 60), mi: f % 60 });
}
function deltaT(y) { // 秒（Espenak & Meeus の近似式）
  let t;
  if (y < 1900) { t = y - 1860; return 7.62 + 0.5737 * t - 0.251754 * t * t + 0.01680668 * t ** 3 - 0.0004473624 * t ** 4 + t ** 5 / 233174; }
  if (y < 1920) { t = y - 1900; return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t ** 3 - 0.000197 * t ** 4; }
  if (y < 1941) { t = y - 1920; return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t ** 3; }
  if (y < 1961) { t = y - 1950; return 29.07 + 0.407 * t - t * t / 233 + t ** 3 / 2547; }
  if (y < 1986) { t = y - 1975; return 45.45 + 1.067 * t - t * t / 260 - t ** 3 / 718; }
  if (y < 2005) { t = y - 2000; return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5; }
  if (y < 2015) { t = y - 2000; return 62.92 + 0.32217 * t + 0.005589 * t * t; }
  if (y < 2050) { t = y - 2015; return 67.6 + 0.55 * t; }   // 実測（2015〜2025年は 67.6→69.2 秒）に合わせた控えめな延長
  if (y < 2150) return -20 + 32 * ((y - 1820) / 100) ** 2 - 0.5628 * (2150 - y);
  t = (y - 1820) / 100; return -20 + 32 * t * t;
}
const ttOf = jd => jd + deltaT(2000 + (jd - 2451545) / 365.25) / 86400;

/* ---------- 太陽（VSOP87 地球） ---------- */
const EL = [
 [[175347046,0,0],[3341656,4.6692568,6283.07585],[34894,4.6261,12566.1517],[3497,2.7441,5753.3849],[3418,2.8289,3.5231],[3136,3.6277,77713.7715],[2676,4.4181,7860.4194],[2343,6.1352,3930.2097],[1324,0.7425,11506.7698],[1273,2.0371,529.691],[1199,1.1096,1577.3435],[990,5.233,5884.927],[902,2.045,26.298],[857,3.508,398.149],[780,1.179,5223.694],[753,2.533,5507.553],[505,4.583,18849.228],[492,4.205,775.523],[357,2.92,0.067],[317,5.849,11790.629],[284,1.899,796.298],[271,0.315,10977.079],[243,0.345,5486.778],[206,4.806,2544.314],[205,1.869,5573.143],[202,2.458,6069.777],[156,0.833,213.299],[132,3.411,2942.463],[126,1.083,20.775],[115,0.645,0.98],[103,0.636,4694.003],[102,0.976,15720.839],[102,4.267,7.114],[99,6.21,2146.17],[98,0.68,155.42],[86,5.98,161000.69],[85,1.3,6275.96],[85,3.67,71430.7],[80,1.81,17260.15],[79,3.04,12036.46],[75,1.76,5088.63],[74,3.5,3154.69],[74,4.68,801.82],[70,0.83,9437.76],[62,3.98,8827.39],[61,1.82,7084.9],[57,2.78,6286.6],[56,4.39,14143.5],[56,3.47,6279.55],[52,0.19,12139.55],[52,1.33,1748.02],[51,0.28,5856.48],[49,0.49,1194.45],[41,5.37,8429.24],[41,2.4,19651.05],[39,6.17,10447.39],[37,6.04,10213.29],[37,2.57,1059.38],[36,1.71,2352.87],[36,1.78,6812.77],[33,0.59,17789.85],[30,0.44,83996.85],[30,2.74,1349.87],[25,3.16,4690.48]],
 [[628331966747,0,0],[206059,2.678235,6283.07585],[4303,2.6351,12566.1517],[425,1.59,3.523],[119,5.796,26.298],[109,2.966,1577.344],[93,2.59,18849.23],[72,1.14,529.69],[68,1.87,398.15],[67,4.41,5507.55],[59,2.89,5223.69],[56,2.17,155.42],[45,0.4,796.3],[36,0.47,775.52],[29,2.65,7.11],[21,5.34,0.98],[19,1.85,5486.78],[19,4.97,213.3],[17,2.99,6275.96],[16,0.03,2544.31],[16,1.43,2146.17],[15,1.21,10977.08],[12,2.83,1748.02],[12,3.26,5088.63],[12,5.27,1194.45],[12,2.08,4694],[11,0.77,553.57],[10,1.3,6286.6],[10,4.24,1349.87],[9,2.7,242.73],[9,5.64,951.72],[8,5.3,2352.87],[6,2.65,9437.76],[6,4.67,4690.48]],
 [[52919,0,0],[8720,1.0721,6283.0758],[309,0.867,12566.152],[27,0.05,3.52],[16,5.19,26.3],[16,3.68,155.42],[10,0.76,18849.23],[9,2.06,77713.77],[7,0.83,775.52],[5,4.66,1577.34],[4,1.03,7.11],[4,3.44,5573.14],[3,5.14,796.3],[3,6.05,5507.55],[3,1.19,242.73],[3,6.12,529.69],[3,0.31,398.15],[3,2.28,553.57],[2,4.38,5223.69],[2,3.75,0.98]],
 [[289,5.844,6283.076],[35,0,0],[17,5.49,12566.15],[3,5.2,155.42],[1,4.72,3.52],[1,5.3,18849.23],[1,5.97,242.73]],
 [[114,3.142,0],[8,4.13,6283.08],[1,3.84,12566.15]],
 [[1,3.14,0]]];
const ER = [
 [[100013989,0,0],[1670700,3.0984635,6283.07585],[13956,3.05525,12566.1517],[3084,5.1985,77713.7715],[1628,1.1739,5753.3849],[1576,2.8469,7860.4194],[925,5.453,11506.77],[542,4.564,3930.21],[472,3.661,5884.927],[346,0.964,5507.553],[329,5.9,5223.694],[307,0.299,5573.143],[243,4.273,11790.629],[212,5.847,1577.344],[186,5.022,10977.079],[175,3.012,18849.228],[110,5.055,5486.778],[98,0.89,6069.78],[86,5.69,15720.84],[86,1.27,161000.69]],
 [[103019,1.10749,6283.07585],[1721,1.0644,12566.1517],[702,3.142,0],[32,1.02,18849.23],[31,2.84,5507.55],[25,1.32,5223.69],[18,1.42,1577.34],[10,5.91,10977.08],[9,1.42,6275.96],[9,0.27,5486.78]],
 [[4359,5.7846,6283.0758],[124,5.579,12566.152],[12,3.14,0],[9,3.63,77713.77]],
 [[145,4.273,6283.076],[7,3.92,12566.15]]];
function vs(series, tau) { let s = 0, tp = 1; for (const terms of series) { let v = 0; for (const t of terms) v += t[0] * Math.cos(t[1] + t[2] * tau); s += v * tp; tp *= tau; } return s / 1e8; }
function nutation(T) { // 黄経の章動（度）
  const om = 125.04452 - 1934.136261 * T, ls = 280.4665 + 36000.7698 * T, lm = 218.3165 + 481267.8813 * T;
  return (-17.2 * sin(om) - 1.32 * sin(2 * ls) - 0.23 * sin(2 * lm) + 0.21 * sin(2 * om)) / 3600;
}
function sunLon(jd) { // 太陽の視黄経（度）。jd は UT
  const J = ttOf(jd), tau = (J - 2451545) / 365250, T = tau * 10;
  const L = vs(EL, tau), R = vs(ER, tau);
  return norm(L * R2D + 180 - 0.09033 / 3600 + nutation(T) - 20.4898 / 3600 / R);
}

/* ---------- 月 ---------- */
const MT = [[0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],[0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],[2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],[0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],[4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],[2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],[2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],[2,0,-1,2,-2602],[2,-1,-2,0,2390],[1,0,1,0,-2348],[2,-2,0,0,2236],[0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],[2,0,1,-2,-1773],[2,0,0,2,-1595],[4,-1,-1,0,1215],[0,0,2,2,-1110],[3,0,-1,0,-892],[2,1,1,0,-810],[4,-1,-2,0,759],[0,2,-1,0,-713],[2,2,-1,0,-700],[2,1,-2,0,691],[2,-1,0,-2,596],[4,0,1,0,549],[0,0,4,0,537],[4,-1,0,0,520],[1,0,-2,0,-487]];
function moonLon(jd) {
  const T = (ttOf(jd) - 2451545) / 36525;
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T + T ** 3 / 538841;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T + T ** 3 / 545868;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T;
  const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T + T ** 3 / 69699;
  const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T * T;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  let s = 0;
  for (const [d, m, mp, f, c] of MT) { const e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1; s += c * e * sin(d * D + m * M + mp * Mp + f * F); }
  const A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.29 * T;
  s += 3958 * sin(A1) + 1962 * sin(Lp - F) + 318 * sin(A2);
  return norm(Lp + s / 1e6 + nutation(T));
}
function newMoonJD(k) { // k 番目の新月（2000年1月6日の新月が k=0）→ JD(UT)
  const T = k / 1236.85;
  let J = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T ** 3 + 0.00000000073 * T ** 4;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const M = 2.5534 + 29.1053567 * k - 0.0000014 * T * T - 0.00000011 * T ** 3;
  const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * T ** 3 - 0.000000058 * T ** 4;
  const F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T - 0.00000227 * T ** 3 + 0.000000011 * T ** 4;
  const Om = 124.7746 - 1.56375588 * k + 0.0020672 * T * T + 0.00000215 * T ** 3;
  J += -0.4072 * sin(Mp) + 0.17241 * E * sin(M) + 0.01608 * sin(2 * Mp) + 0.01039 * sin(2 * F) + 0.00739 * E * sin(Mp - M)
    - 0.00514 * E * sin(Mp + M) + 0.00208 * E * E * sin(2 * M) - 0.00111 * sin(Mp - 2 * F) - 0.00057 * sin(Mp + 2 * F)
    + 0.00056 * E * sin(2 * Mp + M) - 0.00042 * sin(3 * Mp) + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F)
    - 0.00024 * E * sin(2 * Mp - M) - 0.00017 * sin(Om) - 0.00007 * sin(Mp + 2 * M) + 0.00004 * sin(2 * Mp - 2 * F)
    + 0.00004 * sin(3 * M) + 0.00003 * sin(Mp + M - 2 * F) + 0.00003 * sin(2 * Mp + 2 * F) - 0.00003 * sin(Mp + M + 2 * F)
    + 0.00003 * sin(Mp - M + 2 * F) - 0.00002 * sin(Mp - M - 2 * F) - 0.00002 * sin(3 * Mp + M) + 0.00002 * sin(4 * Mp);
  const A = [[299.77, 0.107408, 325], [251.88, 0.016321, 165], [251.83, 26.651886, 164], [349.42, 36.412478, 126], [84.66, 18.206239, 110],
    [141.74, 53.303771, 62], [207.14, 2.453732, 60], [154.84, 7.30686, 56], [34.52, 27.261239, 47], [207.19, 0.121824, 42],
    [291.34, 1.844379, 40], [161.72, 24.198154, 37], [239.56, 25.513099, 35], [331.55, 3.592518, 23]];
  for (let i = 0; i < A.length; i++) J += A[i][2] * 1e-6 * sin(A[i][0] + A[i][1] * k - (i === 0 ? 0.009173 * T * T : 0));
  return J - deltaT(2000 + k / 12.3685) / 86400;
}

/* ---------- 惑星（JPL の近似軌道要素、J2000 黄道） ---------- */
const PEL = {
  mercury: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  venus: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
  earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  mars: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  jupiter: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  uranus: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  neptune: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
  pluto: [39.48211675, 0.2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684, -0.00031596, 0.0000517, 0.00004818, 145.20780515, -0.04062942, -0.01183482]
};
function helio(el, T) {
  const a = el[0] + el[6] * T, e = el[1] + el[7] * T, I = el[2] + el[8] * T, L = el[3] + el[9] * T, w = el[4] + el[10] * T, O = el[5] + el[11] * T;
  const M = nd(L - w), om = w - O, eD = e * R2D;
  let E = M + eD * sin(M);
  for (let i = 0; i < 30; i++) { const dE = (M - (E - eD * sin(E))) / (1 - e * cos(E)); E += dE; if (Math.abs(dE) < 1e-9) break; }
  const xp = a * (cos(E) - e), yp = a * Math.sqrt(1 - e * e) * sin(E);
  const co = cos(om), so = sin(om), cO = cos(O), sO = sin(O), cI = cos(I), sI = sin(I);
  return [(co * cO - so * sO * cI) * xp + (-so * cO - co * sO * cI) * yp,
          (co * sO + so * cO * cI) * xp + (-so * sO + co * cO * cI) * yp,
          (so * sI) * xp + (co * sI) * yp];
}
function planetLon(name, jd) {
  const T = (ttOf(jd) - 2451545) / 36525;
  const p = helio(PEL[name], T), e = helio(PEL.earth, T);
  return norm(Math.atan2(p[1] - e[1], p[0] - e[0]) * R2D + 1.396971 * T + 0.0003086 * T * T + nutation(T));
}
const BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
function bodyLon(b, jd) { return b === 'sun' ? sunLon(jd) : b === 'moon' ? moonLon(jd) : planetLon(b, jd); }

/* ---------- 二十四節気・新月の時刻 ---------- */
const cache = {};
function termJD(lambda, guess) { // 太陽黄経が lambda になる JD(UT)
  let jd = guess;
  for (let i = 0; i < 40; i++) { const d = nd(lambda - sunLon(jd)); jd += d / 360 * 365.2422; if (Math.abs(d) < 1e-7) break; }
  return jd;
}
// 節（月の区切り）。y 年の立春から翌年の小寒まで 12 個。[i] の月支は (2+i)%12
function setsu(y) {
  const key = 's' + y; if (cache[key]) return cache[key];
  const base = jdJST(y, 2, 4, 12), out = [];
  for (let i = 0; i < 12; i++) out.push(termJD(norm(315 + 30 * i), base + i * 30.44));
  return (cache[key] = out);
}
function solarTermJD(y, lambda) { // y 年の中で太陽黄経が lambda になる瞬間（春分=0 を 3/20 前後）
  const g = jdJST(y, 3, 20, 12) + (norm(lambda) / 360) * 365.2422; const yy = norm(lambda) >= 285 ? -365.2422 : 0;
  return termJD(lambda, g + yy);
}
function newMoonsBetween(j0, j1) { // [j0, j1) に入る新月の JD(UT)
  let k = Math.floor((j0 - 2451550.1) / 29.530588861) - 1, out = [];
  for (; ; k++) { const j = newMoonJD(k); if (j >= j1) break; if (j >= j0) out.push(j); }
  return out;
}

/* ---------- 旧暦（日本の天保暦の規則、日本時間） ---------- */
// y 年の冬至を含む月（11月）の前までの 1 年分の月。2033年は暦文化振興協会の推奨（閏11月）に合わせる
function lunarSpan(y) {
  const key = 'l' + y; if (cache[key]) return cache[key];
  const w0 = jstDay(termJD(270, jdJST(y - 1, 12, 22, 12))), w1 = jstDay(termJD(270, jdJST(y, 12, 22, 12)));
  const nms = newMoonsBetween(jdnOf(y - 1, 10, 1) - 0.5, jdnOf(y + 1, 2, 28) - 0.5).map(jstDay);
  const s0 = Math.max(...nms.filter(d => d <= w0)), s1 = Math.max(...nms.filter(d => d <= w1));
  const starts = nms.filter(d => d >= s0 && d < s1); starts.push(s1);
  const z = []; for (let k = 0; k < 12; k++) { // 中気（雨水330°…大寒300°、冬至270° を含む 30° おき）
    for (const yy of [y - 1, y]) z.push(jstDay(solarTermJD(yy, 30 * k)));
  }
  const n = starts.length - 1, months = [];
  let leapIdx = -1;
  if (n === 13) for (let i = 1; i < n; i++) { if (!z.some(d => d >= starts[i] && d < starts[i + 1])) { leapIdx = i; break; } }
  let num = 11;
  for (let i = 0; i < n; i++) {
    if (i > 0 && i !== leapIdx) num = num % 12 + 1;
    months.push({ start: starts[i], end: starts[i + 1], m: num, leap: i === leapIdx });
  }
  // 2033年問題：単純な規則だと閏月の位置がずれるため、推奨案（2033年閏11月）に置き換える
  if (y === 2033 || y === 2034) fix2033(months, y);
  return (cache[key] = months);
}
function fix2033(months, y) {
  // 推奨案：2033/11/22 が11月、2033/12/22 が閏11月、2034/1/20 が12月、2034/2/19 が1月（2033年側は単純な規則のままで同じ）
  if (y !== 2034 || months.length !== 13) return;
  let num = 11;
  months.forEach((o, i) => { o.leap = i === 1; if (i > 1) num = num % 12 + 1; o.m = num; });
}
function lunarDate(jdn) { // 日本の日付（日番号）→ 旧暦 {y, m, d, leap}
  const g = ymdOf(jdn).y;
  for (const y of [g, g + 1, g - 1]) {
    const ms = lunarSpan(y);
    for (const o of ms) if (jdn >= o.start && jdn < o.end) {
      const sy = ymdOf(o.start);
      return { y: sy.y - (o.m >= 11 && sy.m <= 3 ? 1 : 0), m: o.m, d: jdn - o.start + 1, leap: o.leap };
    }
  }
  return null;
}

/* ---------- 干支 ---------- */
const STEM = '甲乙丙丁戊己庚辛壬癸', BR = '子丑寅卯辰巳午未申酉戌亥';
const gz = i => STEM[i % 10] + BR[i % 12];
const sbIdx = (s, b) => { for (let i = 0; i < 60; i++) if (i % 10 === s && i % 12 === b) return i; return -1; };
const dayGZ = jdn => mod(jdn - 2451545 + 54, 60);           // 2000-01-01 = 戊午（54）
const STEM_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];             // 木火土金水
const BR_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
const EL_NAME = ['木', '火', '土', '金', '水'];
// 蔵干（本気・中気・余気）四柱推命の一般的な表
const ZOKAN = [[9], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 6, 4], [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0]];
// 算命学の二十八元（節入りから数えた日数で決まる蔵干）[〜日まで, 干]
const NIJU8 = [[[99, 9]], [[9, 9], [12, 7], [99, 5]], [[7, 4], [14, 2], [99, 0]], [[99, 1]], [[9, 1], [12, 9], [99, 4]], [[5, 4], [14, 6], [99, 2]],
  [[19, 5], [99, 3]], [[9, 3], [12, 1], [99, 5]], [[10, 4], [13, 8], [99, 6]], [[99, 7]], [[9, 7], [12, 3], [99, 4]], [[12, 0], [99, 8]]];
function tsuhen(me, o) { // 日干から見た十神 0..9（比肩 劫財 食神 傷官 偏財 正財 偏官 正官 偏印 印綬）
  const a = STEM_EL[me], b = STEM_EL[o], same = (me % 2) === (o % 2);
  const rel = mod(b - a, 5); // 0 同 1 我生 2 我剋 3 剋我 4 生我
  return rel * 2 + (same ? 0 : 1);
}
const JUNIUN_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];          // 長生の支（陽は順行、陰は逆行）
function juniun(stem, br) { const s = JUNIUN_START[stem]; return stem % 2 === 0 ? mod(br - s, 12) : mod(s - br, 12); } // 0=長生 … 11=養
const kuubou = dgz => { const st = dgz - dgz % 10; return [mod(st % 12 + 10, 12), mod(st % 12 + 11, 12)]; };

/* ---------- 入力の整え ---------- */
// サマータイム（1948〜1951年）。この間の時刻は1時間戻して標準時にする
const DST = [[1948, 5, 2, 9, 12], [1949, 4, 3, 9, 11], [1950, 5, 7, 9, 10], [1951, 5, 6, 9, 9]];
function inDST(y, m, d) { for (const [yy, m0, d0, m1, d1] of DST) if (y === yy) { const v = m * 100 + d; return v >= m0 * 100 + d0 && v < m1 * 100 + d1; } return false; }

/* ---------- 全部をまとめて計算 ---------- */
function compute(inp) {
  // inp: {y,m,d, h?,mi? (時刻があれば), lon?, lat?, place?, sex?('m'|'f'), name?(ローマ字), now?(Date)}
  const notes = [];
  const hasTime = Number.isFinite(inp.h);
  let y = inp.y, m = inp.m, d = inp.d, h = hasTime ? inp.h : 12, mi = hasTime ? (inp.mi || 0) : 0;
  if (hasTime && inDST(y, m, d)) { h -= 1; notes.push('サマータイム期間の生まれなので、時刻を1時間戻して計算しました。'); if (h < 0) { h += 24; const t = ymdOf(jdnOf(y, m, d) - 1); y = t.y; m = t.m; d = t.d; } }
  const jd = jdJST(y, m, d, h, mi), jdn = jdnOf(y, m, d);
  const R = { input: inp, hasTime, notes, jd, jdn };

  // 四柱（年は立春、月は節入りで切り替え）
  const ss = setsu(y), ssPrev = setsu(y - 1);
  const yearNum = jd < ss[0] ? y - 1 : y;
  const list = (yearNum === y ? ss : ssPrev);
  const nextList = setsu(yearNum + 1);
  let mi2 = 0; for (let i = 0; i < 12; i++) if (jd >= list[i]) mi2 = i;
  const setsuStart = list[mi2], setsuNext = mi2 < 11 ? list[mi2 + 1] : nextList[0];
  const ygz = mod(yearNum - 4, 60), ys = ygz % 10;
  const mStem = mod([2, 4, 6, 8, 0][ys % 5] + mi2, 10), mBr = (2 + mi2) % 12, mgz = sbIdx(mStem, mBr);
  const dgz = dayGZ(jdn), ds = dgz % 10;
  let hgz = null;
  if (hasTime) {
    const hb = Math.floor((h + 1) / 2) % 12;
    const stemDay = h >= 23 ? (ds + 1) % 10 : ds; // 23時台は翌日の子の刻として時干を出す
    hgz = sbIdx(mod([0, 2, 4, 6, 8][stemDay % 5] + hb, 10), hb);
  }
  const daysFromSetsu = jdn - jstDay(setsuStart) + 1;
  R.pillars = { year: ygz, month: mgz, day: dgz, hour: hgz, yearNum, monthIdx: mi2, setsuStart, setsuNext, daysFromSetsu };
  R.shichu = shichu(R, inp.sex);
  R.sanmei = sanmei(R);
  R.kyusei = kyusei(yearNum, mi2);
  // 旧暦（日付は 0 時切り替え）。紫微斗数は 23 時台を翌日の子の刻にする
  R.lunar = lunarDate(jdn);
  R.sukuyo = sukuyo(R.lunar);
  R.shibi = hasTime ? shibi(h >= 23 ? lunarDate(jdn + 1) : R.lunar, Math.floor((h + 1) / 2) % 12, inp.sex) : null;
  R.west = west(jd, hasTime, inp.lon, inp.lat);
  R.num = numerology(inp.y, inp.m, inp.d, inp.name, inp.now || new Date());
  return R;
}

function shichu(R, sex) {
  const P = R.pillars, me = P.day % 10;
  const cols = [['年柱', P.year], ['月柱', P.month], ['日柱', P.day], ['時柱', P.hour]].map(([label, i]) => {
    if (i === null) return { label, unknown: true };
    const s = i % 10, b = i % 12;
    return { label, gz: gz(i), stem: s, br: b, zokan: ZOKAN[b], tsuhen: label === '日柱' ? null : tsuhen(me, s), tsuhenZ: tsuhen(me, ZOKAN[b][0]), juniun: juniun(me, b) };
  });
  const el = [0, 0, 0, 0, 0];
  for (const c of cols) if (!c.unknown) { el[STEM_EL[c.stem]]++; el[BR_EL[c.br]]++; }
  // 大運：年干が陽で男性・陰で女性なら順行。起運は節入りまでの日数÷3
  let daiun = null;
  if (sex === 'm' || sex === 'f') {
    const fwd = ((P.year % 10) % 2 === 0) === (sex === 'm');
    const days = fwd ? P.setsuNext - R.jd : R.jd - P.setsuStart;
    const start = Math.max(1, Math.round(days / 3));
    const list = []; for (let k = 1; k <= 8; k++) { const i = mod(P.month + (fwd ? k : -k), 60); list.push({ age: start + (k - 1) * 10, gz: gz(i), tsuhen: tsuhen(me, i % 10), juniun: juniun(me, i % 12) }); }
    daiun = { forward: fwd, start, list };
  }
  return { me, cols, el, kuubou: kuubou(P.day), daiun };
}

function sanmei(R) {
  const P = R.pillars, me = P.day % 10, n = R.pillars.daysFromSetsu;
  const pick = b => { for (const [lim, s] of NIJU8[b]) if (n <= lim) return s; return NIJU8[b][NIJU8[b].length - 1][1]; };
  const yS = P.year % 10, mS = P.month % 10, yB = P.year % 12, mB = P.month % 12, dB = P.day % 12;
  const zY = pick(yB), zM = pick(mB), zD = pick(dB);
  const star = o => tsuhen(me, o); // 十大主星は十神と同じ並び（貫索=比肩 …）
  const ten = { north: star(yS), east: star(zY), center: star(zM), west: star(zD), south: star(mS) };
  const twelve = { young: juniun(me, yB), middle: juniun(me, mB), old: juniun(me, dB) };
  const k = kuubou(P.day);
  return { me, zokan: { year: zY, month: zM, day: zD }, ten, twelve, tenchu: k, inYin: [gz(P.year), gz(P.month), gz(P.day)] };
}

function kyusei(yearNum, monthIdx) {
  let s = yearNum; while (s > 9) s = String(s).split('').reduce((a, c) => a + +c, 0);
  let hon = 11 - s; if (hon > 9) hon -= 9;
  const base = [8, 2, 5][(hon - 1) % 3];
  const getsu = mod(base - monthIdx - 1, 9) + 1;
  return { hon, getsu };
}
// 九星の盤：中宮の星から 中→乾→兌→艮→離→坎→坤→震→巽 の順に 1 ずつ増やす
const PALACE = ['中', '北西', '西', '北東', '南', '北', '南西', '東', '南東'];
function board(center) { const o = {}; for (let i = 0; i < 9; i++) o[PALACE[i]] = mod(center - 1 + i, 9) + 1; return o; }
const STAR_EL = [null, 4, 2, 0, 0, 2, 3, 3, 2, 1];
const OPP = { 北: '南', 南: '北', 東: '西', 西: '東', 北東: '南西', 南西: '北東', 北西: '南東', 南東: '北西' };
const BR_DIR = ['北', '北東', '北東', '東', '南東', '南東', '南', '南西', '南西', '西', '北西', '北西'];
function directions(hon, center, breakBranch) {
  const b = board(center), out = {}, five = Object.keys(b).find(k => b[k] === 5 && k !== '中');
  const me = Object.keys(b).find(k => b[k] === hon && k !== '中');
  const bad = {};
  if (five) { bad[five] = '五黄殺'; bad[OPP[five]] = '暗剣殺'; }
  if (me) { bad[me] = bad[me] || '本命殺'; bad[OPP[me]] = bad[OPP[me]] || '本命的殺'; }
  const ha = OPP[BR_DIR[breakBranch]]; if (ha) bad[ha] = bad[ha] || '破';
  for (const k of Object.keys(OPP)) {
    const s = b[k]; let good = false;
    if (s !== 5 && s !== hon) { const a = STAR_EL[hon], c = STAR_EL[s]; good = a === c || mod(c - a, 5) === 1 || mod(a - c, 5) === 1; }
    out[k] = { star: s, bad: bad[k] || null, good: good && !bad[k] };
  }
  return { board: b, dirs: out };
}

// 宿曜：旧暦の各月 1 日の宿から数える（閏月は前の月と同じ）
const SHUKU = ['昴', '畢', '觜', '参', '井', '鬼', '柳', '星', '張', '翼', '軫', '角', '亢', '氐', '房', '心', '尾', '箕', '斗', '女', '虚', '危', '室', '壁', '奎', '婁', '胃'];
const SHUKU_FIRST = [22, 24, 26, 1, 3, 5, 8, 11, 13, 15, 18, 20];
const shukuOf = lu => lu ? mod(SHUKU_FIRST[lu.m - 1] + lu.d - 1, 27) : null;
const SANKU = ['命', '栄', '衰', '安', '危', '成', '壊', '友', '親', '業', '栄', '衰', '安', '危', '成', '壊', '友', '親', '胎', '栄', '衰', '安', '危', '成', '壊', '友', '親'];
function sukuyo(lu) { const s = shukuOf(lu); return s === null ? null : { shuku: s, name: SHUKU[s] + '宿' }; }
const sankuRel = (from, to) => SANKU[mod(to - from, 27)];

// 紫微斗数（14主星・文昌文曲左輔右弼・四化・12宮・大限）
const NAYIN = '金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水';
const KYOKU = { 水: 2, 木: 3, 金: 4, 土: 5, 火: 6 };
const PALACES = ['命宮', '兄弟宮', '夫妻宮', '子女宮', '財帛宮', '疾厄宮', '遷移宮', '交友宮', '官禄宮', '田宅宮', '福徳宮', '父母宮'];
const SIHUA = { // 年干 → [化禄, 化権, 化科, 化忌]
  0: ['廉貞', '破軍', '武曲', '太陽'], 1: ['天機', '天梁', '紫微', '太陰'], 2: ['天同', '天機', '文昌', '廉貞'], 3: ['太陰', '天同', '天機', '巨門'],
  4: ['貪狼', '太陰', '右弼', '天機'], 5: ['武曲', '貪狼', '天梁', '文曲'], 6: ['太陽', '武曲', '太陰', '天同'], 7: ['巨門', '太陽', '文曲', '文昌'],
  8: ['天梁', '紫微', '左輔', '武曲'], 9: ['破軍', '巨門', '太陰', '貪狼'] };
function shibi(lu, hb, sex) {
  if (!lu) return null;
  let m = lu.m; if (lu.leap && lu.d >= 16) m = m % 12 + 1;   // 閏月の後半は翌月として扱う
  const yIdx = mod(lu.y - 4, 60), ys = yIdx % 10, yb = yIdx % 12;
  const ming = mod(2 + (m - 1) - hb, 12), shin = mod(2 + (m - 1) + hb, 12);
  const torStem = [2, 4, 6, 8, 0][ys % 5];
  const stemOf = b => mod(torStem + (b - 2), 10);
  const mgzI = sbIdx(stemOf(ming), ming);
  const el = NAYIN[Math.floor(mgzI / 2)], kyoku = KYOKU[el];
  const d = lu.d; let x = 0; while ((d + x) % kyoku) x++;
  const q = (d + x) / kyoku, pos = x % 2 === 0 ? q + x : q - x;
  const z = mod(2 + pos - 1, 12), f = mod(4 - z, 12);
  const stars = {};
  const put = (name, b) => { (stars[b] = stars[b] || []).push(name); };
  [['紫微', 0], ['天機', -1], ['太陽', -3], ['武曲', -4], ['天同', -5], ['廉貞', -8]].forEach(([n, o]) => put(n, mod(z + o, 12)));
  [['天府', 0], ['太陰', 1], ['貪狼', 2], ['巨門', 3], ['天相', 4], ['天梁', 5], ['七殺', 6], ['破軍', 10]].forEach(([n, o]) => put(n, mod(f + o, 12)));
  const aux = {}; [['文昌', mod(10 - hb, 12)], ['文曲', mod(4 + hb, 12)], ['左輔', mod(4 + m - 1, 12)], ['右弼', mod(10 - (m - 1), 12)]].forEach(([n, b]) => { aux[b] = aux[b] || []; aux[b].push(n); });
  const hua = {}; SIHUA[ys].forEach((n, i) => { hua[n] = '禄権科忌'[i]; });
  const palaces = [];
  for (let k = 0; k < 12; k++) { const b = mod(ming - k, 12); palaces.push({ name: PALACES[k], br: b, stem: stemOf(b), stars: stars[b] || [], aux: aux[b] || [], shin: b === shin }); }
  let dai = null;
  if (sex === 'm' || sex === 'f') {
    const fwd = (ys % 2 === 0) === (sex === 'm');
    dai = []; for (let k = 0; k < 12; k++) { const b = mod(ming + (fwd ? k : -k), 12); dai.push({ br: b, from: kyoku + k * 10, to: kyoku + k * 10 + 9, palace: palaces.find(p => p.br === b).name }); }
  }
  const main = stars[ming] || [];
  const borrowed = main.length ? null : (stars[mod(ming + 6, 12)] || []);
  return { lunar: lu, monthUsed: m, ming, shin, kyoku, kyokuName: el + kyoku + '局', yearGZ: gz(yIdx), palaces, hua, main, borrowed, dai, ziwei: z };
}

// 西洋占星術
const SIGNS = ['牡羊座', '牡牛座', '双子座', '蟹座', '獅子座', '乙女座', '天秤座', '蠍座', '射手座', '山羊座', '水瓶座', '魚座'];
const BODY_JA = { sun: '太陽', moon: '月', mercury: '水星', venus: '金星', mars: '火星', jupiter: '木星', saturn: '土星', uranus: '天王星', neptune: '海王星', pluto: '冥王星', asc: 'ASC（上昇点）', mc: 'MC（天頂）' };
function obliq(T) { return 23.4392911 - 0.0130042 * T; }
function ascMc(jd, lon, lat) {
  const T = (jd - 2451545) / 36525, e = obliq(T) + 0.00256 * cos(125.04 - 1934.136 * T);
  const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T - T ** 3 / 38710000;
  const ramc = norm(gmst + lon + nutation(T) * cos(e));
  const mc = norm(Math.atan2(sin(ramc), cos(ramc) * cos(e)) * R2D);
  const asc = norm(Math.atan2(cos(ramc), -(sin(ramc) * cos(e) + Math.tan(lat * D2R) * sin(e))) * R2D);
  // プラシーダス
  const lonOfRA = ra => norm(Math.atan2(sin(ra), cos(ra) * cos(e)) * R2D);
  const decOf = l => Math.asin(sin(e) * sin(l)) * R2D;
  const dsa = l => { const v = -Math.tan(lat * D2R) * Math.tan(decOf(l) * D2R); return Math.acos(Math.max(-1, Math.min(1, v))) * R2D; };
  const cusp = (frac, lower) => {
    let l = norm(ramc + (lower ? 180 - 90 * frac * 2 : 90 * frac * 2) ); l = lonOfRA(l);
    for (let i = 0; i < 30; i++) {
      const D = dsa(l), N = 180 - D;
      const ra = lower ? ramc + 180 - N * (1 - frac) : ramc + D * frac;  // lower: frac=1/3 → 第2ハウス(RA=RAMC+D+N/3)
      const nl = lonOfRA(norm(ra)); if (Math.abs(nd(nl - l)) < 1e-7) { l = nl; break; } l = nl;
    }
    return l;
  };
  const c11 = cusp(1 / 3, false), c12 = cusp(2 / 3, false), c2 = cusp(1 / 3, true), c3 = cusp(2 / 3, true);
  const cusps = [asc, c2, c3, norm(mc + 180), norm(c11 + 180), norm(c12 + 180), norm(asc + 180), norm(c2 + 180), norm(c3 + 180), mc, c11, c12];
  return { asc, mc, cusps };
}
function houseOf(l, cusps) { for (let i = 0; i < 12; i++) { const a = cusps[i], b = cusps[(i + 1) % 12]; if (norm(l - a) < norm(b - a)) return i + 1; } return 1; }
const ASPECTS = [[0, '合（0°）'], [60, 'セクスタイル（60°）'], [90, 'スクエア（90°）'], [120, 'トライン（120°）'], [180, 'オポジション（180°）']];
function west(jd, hasTime, lon, lat) {
  const pos = {}, retro = {};
  for (const b of BODIES) { pos[b] = bodyLon(b, jd); if (b !== 'sun' && b !== 'moon') retro[b] = nd(bodyLon(b, jd + 0.5) - bodyLon(b, jd - 0.5)) < 0; }
  // 時刻不明なら月は1日の幅（0時〜24時）を見る
  let moonRange = null;
  if (!hasTime) { const j0 = jd - 0.5, j1 = jd + 0.5; const a = Math.floor(moonLon(j0) / 30), b = Math.floor(moonLon(j1) / 30); if (a !== b) moonRange = [a, b]; }
  const sunEdge = (() => { const a = Math.floor(sunLon(jd - 0.5) / 30), b = Math.floor(sunLon(jd + 0.5) / 30); return a !== b ? [a, b] : null; })();
  let houses = null;
  if (hasTime && Number.isFinite(lon) && Number.isFinite(lat)) {
    houses = ascMc(jd, lon, lat); pos.asc = houses.asc; pos.mc = houses.mc;
  }
  const el = [0, 0, 0, 0], mo = [0, 0, 0];
  const wts = { sun: 3, moon: 3, asc: 2, mercury: 1, venus: 1, mars: 1, jupiter: 1, saturn: 1 };
  for (const b in wts) if (pos[b] !== undefined && !(b === 'moon' && moonRange)) { const s = Math.floor(pos[b] / 30); el[s % 4] += wts[b]; mo[s % 3] += wts[b]; }
  const asp = [], keys = BODIES.concat(houses ? ['asc', 'mc'] : []);
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    const a = keys[i], c = keys[j]; if ((!hasTime && (a === 'moon' || c === 'moon'))) continue;
    if ((a === 'asc' && c === 'mc')) continue;
    const dd = Math.abs(nd(pos[a] - pos[c]));
    const orb = (a === 'sun' || a === 'moon' || c === 'sun' || c === 'moon') ? 8 : 6;
    for (const [ang, nm] of ASPECTS) if (Math.abs(dd - ang) <= orb) asp.push({ a, b: c, type: ang, name: nm, orb: Math.abs(dd - ang) });
  }
  asp.sort((x, y) => x.orb - y.orb);
  return { pos, retro, moonRange, sunEdge, houses, el, mo, aspects: asp, houseOf: houses ? (l => houseOf(l, houses.cusps)) : null };
}

// 数秘術（全部の数字を足す方式。11・22・33 は止める）
const reduce = (n, keep = true) => { while (n > 9 && !(keep && (n === 11 || n === 22 || n === 33))) n = String(n).split('').reduce((a, c) => a + +c, 0); return n; };
const PYTH = c => { const i = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(c); return i < 0 ? 0 : (i % 9) + 1; };
function numerology(y, m, d, name, now) {
  const digits = ('' + y + m + d).split('').reduce((a, c) => a + +c, 0);
  const life = reduce(digits), birth = reduce(d);
  const out = { life, birth, sum: digits };
  const ty = now.getFullYear(), tm = now.getMonth() + 1, td = now.getDate();
  out.pyear = reduce(reduce(m, false) + reduce(d, false) + reduce(ty, false), false);
  out.pmonth = reduce(out.pyear + tm, false);
  out.pday = reduce(out.pmonth + reduce(td, false), false);
  if (name) {
    const s = name.toUpperCase().replace(/[^A-Z]/g, '');
    if (s.length) {
      const v = s.split('').filter(c => 'AEIOU'.includes(c)), c2 = s.split('').filter(c => !'AEIOU'.includes(c));
      out.expr = reduce(s.split('').reduce((a, c) => a + PYTH(c), 0));
      out.soul = v.length ? reduce(v.reduce((a, c) => a + PYTH(c), 0)) : null;
      out.pers = c2.length ? reduce(c2.reduce((a, c) => a + PYTH(c), 0)) : null;
      out.name = s;
    }
  }
  return out;
}

/* ---------- 今日 ---------- */
function today(R, now) {
  now = now || new Date();
  const ty = now.getFullYear(), tm = now.getMonth() + 1, td = now.getDate();
  const jdn = jdnOf(ty, tm, td), jd = jdJST(ty, tm, td, 12, 0);
  const dgz = dayGZ(jdn);
  const lu = lunarDate(jdn), sh = shukuOf(lu);
  // 九星の今年・今月（立春と節入りで切り替え）
  const ss = setsu(ty); const yn = jd < ss[0] ? ty - 1 : ty; const lst = yn === ty ? ss : setsu(ty - 1);
  let mi2 = 0; for (let i = 0; i < 12; i++) if (jd >= lst[i]) mi2 = i;
  const ky = kyusei(yn, mi2);
  const mBr = (2 + mi2) % 12;
  const dirs = directions(R.kyusei.hon, ky.getsu, mBr);
  const moon = moonLon(jd), sunS = Math.floor(R.west.pos.sun / 30), moonS = Math.floor(moon / 30);
  const num = numerology(R.input.y, R.input.m, R.input.d, null, now);
  return {
    ymd: { y: ty, m: tm, d: td }, jdn, dgz, gz: gz(dgz), tsuhen: tsuhen(R.pillars.day % 10, dgz % 10), juniun: juniun(R.pillars.day % 10, dgz % 12),
    lunar: lu, shuku: sh, shukuRel: (sh !== null && R.sukuyo) ? sankuRel(R.sukuyo.shuku, sh) : null,
    month: { star: ky.getsu, yearStar: ky.hon, br: mBr, dirs },
    moonSign: moonS, moonRel: mod(moonS - sunS, 12), pday: num.pday, pyear: num.pyear,
    tenchuDay: R.shichu.kuubou.includes(dgz % 12)
  };
}

G.MJ = { compute, today, gz, STEM, BR, EL_NAME, STEM_EL, BR_EL, SHUKU, SIGNS, BODY_JA, BODIES, PALACE, board, directions, sankuRel,
  // 検算用
  _: { sunLon, moonLon, planetLon, newMoonJD, setsu, termJD, solarTermJD, lunarSpan, lunarDate, jdnOf, ymdOf, jdJST, jstParts, jstDay, dayGZ, kyusei, ascMc, deltaT, newMoonsBetween, shukuOf, reduce } };
})(typeof window !== 'undefined' ? window : globalThis);
