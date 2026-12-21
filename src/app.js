/* 画面の組み立て（計算は calc.js） */
(function () {
'use strict';
const T = window.MJ_TEXT, M = window.MJ, $ = s => document.querySelector(s);
const KEY = 'meijutsu-v1';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PREF = [['北海道',141.35,43.06],['青森県',140.74,40.82],['岩手県',141.15,39.70],['宮城県',140.87,38.27],['秋田県',140.10,39.72],['山形県',140.36,38.24],['福島県',140.47,37.75],['茨城県',140.45,36.34],['栃木県',139.88,36.57],['群馬県',139.06,36.39],['埼玉県',139.65,35.86],['千葉県',140.12,35.61],['東京都',139.69,35.69],['神奈川県',139.64,35.45],['新潟県',139.02,37.90],['富山県',137.21,36.70],['石川県',136.63,36.59],['福井県',136.22,36.07],['山梨県',138.57,35.66],['長野県',138.18,36.65],['岐阜県',136.72,35.39],['静岡県',138.38,34.98],['愛知県',136.91,35.18],['三重県',136.51,34.73],['滋賀県',135.87,35.00],['京都府',135.76,35.02],['大阪府',135.52,34.69],['兵庫県',135.18,34.69],['奈良県',135.83,34.69],['和歌山県',135.17,34.23],['鳥取県',134.24,35.50],['島根県',133.05,35.47],['岡山県',133.93,34.66],['広島県',132.46,34.40],['山口県',131.47,34.19],['徳島県',134.56,34.07],['香川県',134.04,34.34],['愛媛県',132.77,33.84],['高知県',133.53,33.56],['福岡県',130.42,33.61],['佐賀県',130.30,33.25],['長崎県',129.87,32.74],['熊本県',130.74,32.79],['大分県',131.61,33.24],['宮崎県',131.42,31.91],['鹿児島県',130.56,31.56],['沖縄県',127.68,26.21]];
const ELN = ['木', '火', '土', '金', '水'];
const WEST_EL = { 火: 1, 地: 2, 風: 0, 水: 4 };   // 西洋のエレメント → 五行（独自の対応：風は木＝巽の風）
const WD = '日月火水木金土';
// 専門用語のやさしい言いかえ
const TSU_PLAIN = ['マイペース型', 'チームワーク型', '楽しむ型', '感性型', '社交・商売型', 'コツコツ型', '行動・挑戦型', 'きちんと型', 'ひらめき型', '学び型'];
const SANKU_PLAIN = { 命: 'そっくりな二人', 業: '前世からの縁', 胎: '未来につながる縁', 栄: 'ともに栄える縁', 親: '家族のような縁', 友: '友だちの縁', 成: 'いっしょに成し遂げる縁', 安: '安らぎの縁', 衰: 'ゆるみやすい縁', 危: '刺激し合う縁', 壊: '強く影響し合う縁' };
const ELP = ['木（伸びる力）', '火（照らす力）', '土（育む力）', '金（磨く力）', '水（流れる知恵）'];
const term = t => `<small class="term">${t}</small>`;

/* ---------- フォーム ---------- */
function opt(sel, from, to, pad, selected) { let h = ''; for (let i = from; i <= to; i++) h += `<option value="${i}"${i === selected ? ' selected' : ''}>${pad ? String(i).padStart(2, '0') : i}</option>`; sel.insertAdjacentHTML('beforeend', h); }
opt($('#y'), 1900, 2100, false, 1990); opt($('#m'), 1, 12, false, 1); opt($('#d'), 1, 31, false, 1);
opt($('#h'), 0, 23, false, -1); opt($('#mi'), 0, 59, true, 0);
$('#pl').insertAdjacentHTML('beforeend', PREF.map((p, i) => `<option value="${i}">${p[0]}</option>`).join(''));
function fixDays() { const y = +$('#y').value, m = +$('#m').value, n = new Date(y, m, 0).getDate(), d = $('#d'); const cur = +d.value; d.innerHTML = ''; opt(d, 1, n, false, Math.min(cur, n)); }
$('#y').addEventListener('change', fixDays); $('#m').addEventListener('change', fixDays);
const timeOn = () => { const on = $('#h').value !== ''; $('#mi').disabled = !on; };
$('#h').addEventListener('change', timeOn); timeOn();

function readForm() {
  const o = { y: +$('#y').value, m: +$('#m').value, d: +$('#d').value };
  if ($('#h').value !== '') { o.h = +$('#h').value; o.mi = +$('#mi').value; }
  if ($('#pl').value !== '') o.pl = +$('#pl').value;
  const sx = document.querySelector('input[name=sex]:checked').value; if (sx) o.sex = sx;
  const nm = $('#nm').value.trim(); if (nm) o.name = nm;
  return o;
}
function writeForm(o) {
  $('#y').value = o.y; $('#m').value = o.m; fixDays(); $('#d').value = o.d;
  $('#h').value = Number.isFinite(o.h) ? o.h : ''; $('#mi').value = o.mi || 0; timeOn();
  $('#pl').value = Number.isFinite(o.pl) ? o.pl : '';
  document.querySelectorAll('input[name=sex]').forEach(r => { r.checked = r.value === (o.sex || ''); });
  $('#nm').value = o.name || '';
}
$('#f').addEventListener('submit', e => {
  e.preventDefault();
  const o = readForm();
  try { if ($('#keep').checked) localStorage.setItem(KEY, JSON.stringify(o)); else localStorage.removeItem(KEY); } catch (_) {}
  run(o, true);
});

/* ---------- 計算して表示 ---------- */
function run(o, scroll) {
  const inp = Object.assign({}, o);
  let placeNote = '';
  if (Number.isFinite(o.pl)) { inp.lon = PREF[o.pl][1]; inp.lat = PREF[o.pl][2]; inp.place = PREF[o.pl][0]; }
  else if (Number.isFinite(o.h)) { inp.lon = 139.69; inp.lat = 35.69; inp.place = '東京都'; placeNote = '生まれた場所が未入力なので、ASCとハウスは東京で計算しています。'; }
  const R = M.compute(inp);
  if (placeNote) R.notes.push(placeNote);
  const D = M.today(R, new Date());
  const html = [secToday(R), secSum(R), secAisho(), secWest(R), secShichu(R), secSanmei(R), secKyusei(R, D), secShibi(R), secSukuyo(R, D), secNum(R)].join('');
  $('#out').innerHTML = html;
  $('#result').classList.add('show');
  if (scroll) $('#s-today').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const sec = (id, title, sub, orig, body, img) => `<section class="sec" id="${id}"><div class="bn" style="background-image:url(img/${img}.jpg)"><h2>${title}${sub ? `<small>${sub}</small>` : ''}</h2></div>${orig ? `<p class="orig">${orig}</p>` : ''}${body}</section>`;
const easy = (txt, kws) => `<div class="easy"><b>ひとことで言うと</b><p>${txt}</p>${kws ? kw(kws) : ''}</div>`;
const more = (label, inner) => `<details class="more"><summary>${label}</summary>${inner}</details>`;
const first = t => String(t).split('。')[0] + '。';
const kw = list => `<div class="kw">${list.map(k => `<span>${esc(k)}</span>`).join('')}</div>`;
const how = items => `<details class="how"><summary>計算の方式</summary><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul></details>`;
const signOf = l => Math.floor(l / 30);
const deg = l => `${Math.floor(l % 30)}°${String(Math.floor((l % 1) * 60)).padStart(2, '0')}′`;
const dateJa = (y, m, d) => `${y}年${m}月${d}日`;
const lunarJa = lu => lu ? `旧暦${lu.leap ? '閏' : ''}${lu.m}月${lu.d}日` : '';
function birthLabel(R) { const i = R.input; return dateJa(i.y, i.m, i.d) + (R.hasTime ? ` ${i.h}時${String(i.mi || 0).padStart(2, '0')}分` : '（時刻なし）'); }

/* 今日の運勢（昨日〜1週間先まで） */
const TSU_SCORE = [0, 0, 1, 0, 1, 1, -1, 1, 0, 1];
// 通変星ごとの「仕事」「お金」の目安（1〜5）
const TSU_WORK = [3, 3, 3, 3, 4, 5, 2, 5, 3, 4], TSU_MONEY = [3, 2, 4, 2, 5, 5, 2, 3, 2, 3];
const STAR_WORD = ['', 'ひと休みの日', 'いつもどおりが吉', 'まずまず好調', '追い風の日', '絶好調の日'];
const STAR_SHORT = ['', 'ひと休み', 'ふつう', 'まずまず', '好調', '絶好調'];
const lv = (n) => Math.max(1, Math.min(5, n));
// 十二運の強さ（算命学の十二大従星のエネルギー：長生〜養の順）
const JU_E = [9, 7, 10, 11, 12, 8, 4, 2, 5, 1, 3, 6];
const clampP = v => Math.max(12, Math.min(99, Math.round(v)));
const ptStars = p => p >= 85 ? 5 : p >= 70 ? 4 : p >= 55 ? 3 : p >= 40 ? 2 : 1;
function dayInfo(R, date) {
  const D = M.today(R, date);
  const sk = D.shukuRel ? T.sanku[D.shukuRel] : null, mr = T.moonrel[D.moonRel];
  const tc = D.tenchuDay ? 1 : 0, en = (JU_E[D.juniun] - 6.5);   // その日の勢い（-5.5〜+5.5）
  const cat = {
    '対人運': clampP(58 + (sk ? sk.score : 0) * 13 + en * 1.6 - tc * 10),
    '仕事運': clampP(28 + TSU_WORK[D.tsuhen] * 11 + en * 2.2 - tc * 10),
    '金運': clampP(26 + TSU_MONEY[D.tsuhen] * 11 + en * 1.4 - tc * 8),
    '気分': clampP(58 + mr.score * 13 + en * 1.2 - tc * 6)
  };
  const v = Object.values(cat), avg = v.reduce((a, b) => a + b, 0) / 4;
  const pts = clampP(avg * 0.7 + Math.max(...v) * 0.3);
  const stars = ptStars(pts);
  const luckyEl = (M.STEM_EL[D.dgz % 10] + 1) % 5;
  return Object.assign(D, { date, sk, mr, stars, pts, cat, luckyEl, ts: T.tsuhen[D.tsuhen] });
}
const starStr = n => `${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i>`;
function addDays(base, k) { const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + k, 12); return d; }
let CUR = null;   // いま表示している結果
function catMsg(cat, past) {
  const e = Object.entries(cat), mx = Math.max(...e.map(x => x[1])), mn = Math.min(...e.map(x => x[1]));
  const top = e.filter(x => x[1] === mx).map(x => `<b>${x[0]}（${x[1]}点）</b>`).join('と'), low = e.filter(x => x[1] === mn).map(x => x[0]).join('と');
  if (mx < 50) return past ? '全体に控えめな一日でした。' : '全体に控えめな日。無理をせず、いつもの用事を丁寧に。';
  if (mx - mn < 8) return past ? '全体にバランスのとれた一日でした。' : '全体にバランスのとれた日です。';
  return past ? `${top}が好調で、${low}はやや控えめな一日でした。` : `いちばん好調なのは${top}。${low}はやや控えめなので、そこだけ少し慎重に。`;
}
const ptBar = (n, v) => `<div><b>${n}</b><span class="pt">${v}<small>点</small></span><span class="pbar"><i style="width:${v}%" class="${v >= 70 ? 'hi' : v < 45 ? 'lo' : ''}"></i></span></div>`;
function catMsg(cat, past) {
  const e = Object.entries(cat), mx = Math.max(...e.map(x => x[1])), mn = Math.min(...e.map(x => x[1]));
  const top = e.filter(x => x[1] === mx).map(x => `<b>${x[0]}</b>`).join('と'), low = e.filter(x => x[1] === mn).map(x => x[0]).join('と');
  if (mx <= 2) return past ? '全体に控えめな一日でした。' : '全体に控えめな日。無理をせず、いつもの用事を丁寧に。';
  if (mx === mn) return past ? '全体にバランスのとれた一日でした。' : '全体にバランスのとれた日です。';
  return past ? `${top}が好調で、${low}はやや控えめな一日でした。` : `いちばん好調なのは${top}。${low}はやや控えめなので、そこだけ少し慎重に。`;
}
function dayDetail(R, I, k) {
  const date = I.date, wd = WD[date.getDay()];
  const label = k === -1 ? '昨日' : k === 0 ? '今日' : k === 1 ? '明日' : `${date.getMonth() + 1}/${date.getDate()}`;
  const dir = I.month.dirs.dirs, goods = Object.keys(dir).filter(x => dir[x].good);
  const past = k < 0;
  return `<div class="dhead">
    <div class="dl"><div class="dlab">${label}の運勢${past ? '<small>（ふりかえり）</small>' : ''}</div><div class="ddate">${date.getMonth() + 1}月${date.getDate()}日（${wd}）<small>${lunarJa(I.lunar)}</small></div></div>
    <div class="dr"><div class="total">総合 <b>${I.pts}</b>点</div><div class="bigstars">${starStr(I.stars)}</div><div class="dword">${STAR_WORD[I.stars]}</div></div>
   </div>
   <p class="dmsg">${past ? '昨日は' : ''}${esc(T.pday[I.pday].replace('日。', '日'))}${past ? 'でした。' : '。'}${catMsg(I.cat, past)}</p>
   <div class="cats">${Object.entries(I.cat).map(([n, v]) => ptBar(n, v)).join('')}</div>
   <div class="lucky">
    <div><small>ラッキーカラー</small><b><span class="sw e${I.luckyEl}"></span>${T.gogyo.colors[I.luckyEl]}</b></div>
    <div><small>ラッキーナンバー</small><b>${I.pday}</b></div>
    <div><small>今月の吉方位</small><b>${goods.length ? goods.join('・') : 'なし'}</b></div>
   </div>
   <ul class="tl">
    ${I.sk ? `<li><b>人との縁<small>宿曜より：今日は「${SANKU_PLAIN[I.sk.name]}」の日</small></b><span>${I.sk.day}</span></li>` : ''}
    <li><b>仕事・行動<small>四柱推命より：今日は「${TSU_PLAIN[I.tsuhen]}」の日</small></b><span>${I.ts.day}</span></li>
    <li><b>気持ち<small>西洋占星術より：今日の月は${M.SIGNS[I.moonSign]}</small></b><span>${I.mr.text}</span></li>
    ${I.tenchuDay ? `<li><b>注意<small>算命学より：運気の充電日（天中殺）</small></b><span>運気がひと休みする日（算命学でいう天中殺）です。新しいことを始めるより、いつもの用事を丁寧にこなすのに向いています。</span></li>` : ''}
   </ul>`;
}
function secToday(R) {
  const base = new Date(), days = [];
  for (let k = -1; k <= 6; k++) days.push(dayInfo(R, addDays(base, k)));
  CUR = { R, days, sel: 1 };
  const week = days.map((I, i) => {
    const k = i - 1, d = I.date;
    return `<button type="button" class="wd s${I.stars}${i === 1 ? ' on' : ''}${d.getDay() === 0 ? ' sun' : d.getDay() === 6 ? ' sat' : ''}" data-day="${i}">
      <span class="wl">${k === -1 ? '昨日' : k === 0 ? '今日' : k === 1 ? '明日' : WD[d.getDay()]}</span><span class="wn">${d.getMonth() + 1}/${d.getDate()}</span>
      <span class="wbar"><i style="height:${I.pts}%"></i></span><span class="wp">${I.pts}<small>点</small></span><span class="ws">${'★'.repeat(I.stars)}</span><span class="ww">${STAR_SHORT[I.stars]}</span></button>`;
  }).join('');
  const best = days.slice(1).reduce((a, b) => b.pts > a.pts ? b : a);
  const D = days[1], dir = D.month.dirs.dirs;
  const comp = ['北西', '北', '北東', '西', '中', '東', '南西', '南', '南東'].map(k => {
    if (k === '中') return `<div class="c"><b>中央</b>${'〇一二三四五六七八九'[D.month.star]}</div>`;
    const o = dir[k]; return `<div class="${o.good ? 'good' : o.bad ? 'bad' : ''}"><b>${k}</b>${'〇一二三四五六七八九'[o.star]}${o.bad ? `<span title="${o.bad}">避けたい</span>` : o.good ? '<span>おすすめ</span>' : ''}</div>`;
  }).join('');
  const goods = Object.keys(dir).filter(k => dir[k].good);
  const body = `<h3 class="h3">1週間の運勢</h3>
  <p class="sub2">日付を押すと、その日の運勢を表示します。この先7日でいちばん良いのは <b>${best.date.getMonth() + 1}月${best.date.getDate()}日（${WD[best.date.getDay()]}）の${best.pts}点</b> です。</p>
  <div class="week">${week}</div>
  <div class="dcard" id="dcard">${dayDetail(R, D, 0)}</div>
  <h3 class="h3">今月の吉方位（九星気学）</h3>
  <p style="margin:0;font-size:14.5px">${goods.length ? `<b>${goods.join('・')}</b>が、あなた（${T.kyusei[R.kyusei.hon].name}）にとっての吉方位です。旅行やお出かけの参考に。` : '今月は本命星にとっての吉方位がありません。遠出は来月以降の計画にすると安心です。'}</p>
  <div class="compass" aria-label="方位盤（上が北）">${comp}</div>
  <p class="note">方位盤は上が北。緑が今月おすすめの方位、赤は九星気学で今月は避けたほうがよいとされる方位です。</p>
  ${how(['対人運は宿曜、仕事運と金運は四柱推命の通変星、気分は月の角度を中心に、その日の勢い（算命学の十二大従星のエネルギー）を加えて100点満点にしています。天中殺の日は少し下げています。', '総合点は4つの点数の平均に、いちばん高い点数を少し加えたものです。星の数は総合点から（85点以上で★5）。', 'ラッキーナンバーは数秘術の個人日（生まれた月日＋その日の年月日を1けたにした数）です。', 'ラッキーカラーは、その日の干の五行が生み出す五行（木→火→土→金→水→木）の色です。', '吉方位：月盤で本命星と相生・比和の星がある方位から、五黄殺・暗剣殺・本命殺・本命的殺・月破を除いています。'])}`;
  return sec('s-today', '今日の運勢', `${base.getMonth() + 1}月${base.getDate()}日（${WD[base.getDay()]}）・昨日から1週間先まで`, '', body, 'today');
}
document.addEventListener('click', e => {
  const b = e.target.closest('.wd'); if (!b || !CUR) return;
  const i = +b.dataset.day; CUR.sel = i;
  document.querySelectorAll('.wd').forEach(x => x.classList.toggle('on', x === b));
  $('#dcard').innerHTML = dayDetail(CUR.R, CUR.days[i], i - 1);
});

/* まとめ */
function gogyoTally(R) {
  const el = R.shichu.el.slice();
  el[[null, 4, 2, 0, 0, 2, 3, 3, 2, 1][R.kyusei.hon]] += 2;
  if (R.shibi) el['木火土金水'.indexOf(R.shibi.kyokuName[0])] += 2;
  const w = R.west;
  el[WEST_EL[T.signs[signOf(w.pos.sun)].el]] += 2;
  if (!w.moonRange) el[WEST_EL[T.signs[signOf(w.pos.moon)].el]] += 1;
  if (w.pos.asc !== undefined) el[WEST_EL[T.signs[signOf(w.pos.asc)].el]] += 1;
  return el;
}
let FAMOUS = null;
function famousLike(R) {
  if (!FAMOUS) FAMOUS = T.famous.map(([n, y, m, d, j]) => { const F = M.compute({ y, m, d }); return { n, y, m, d, j, F }; });
  const sun = signOf(R.west.pos.sun);
  return FAMOUS.map(f => {
    const F = f.F, why = []; let sc = 0;
    if (F.shichu.me === R.shichu.me) { sc += 3; why.push(`生まれた日の性質（${T.stems[R.shichu.me].img}タイプ）`); }
    if (signOf(F.west.pos.sun) === sun) { sc += 2; why.push(`星座（${M.SIGNS[sun]}）`); }
    if (F.sanmei.ten.center === R.sanmei.ten.center) { sc += 2; why.push(`心の中心の星（${T.sanmei_ten[R.sanmei.ten.center].kw[0]}の星）`); }
    if (F.kyusei.hon === R.kyusei.hon) { sc += 2; why.push(`生まれ年の星（${T.kyusei[R.kyusei.hon].name}）`); }
    if (R.sukuyo && F.sukuyo && F.sukuyo.shuku === R.sukuyo.shuku) { sc += 2; why.push(`宿（${R.sukuyo.name}）`); }
    if (F.num.life === R.num.life) { sc += 2; why.push(`生まれの数（${R.num.life}）`); }
    if (F.sanmei.tenchu[0] === R.sanmei.tenchu[0]) { sc += 1; why.push('運気の波'); }
    const bday = f.m === R.input.m && f.d === R.input.d;
    if (bday) sc += 1.5;
    return { f, sc, why, bday };
  }).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc || a.f.y - b.f.y).slice(0, 4);
}
function famousBlock(R) {
  const L = famousLike(R); if (!L.length) return '';
  return `<h3 class="h3">あなたに似ている有名人</h3>
  <p class="hint2" style="margin:0 0 6px">7つの占いで同じ結果が多い有名人です（似ている度合いの高い順）。</p>
  <div class="fam">${L.map(({ f, sc, why, bday }) => `<div class="fm"><div class="fn">${esc(f.n)}<small>${esc(f.j)}</small></div><div class="fd">${f.y}年${f.m}月${f.d}日生まれ${bday ? '<span class="same">誕生日が同じ！</span>' : ''}</div>
   <div class="fs">似ている度 <b>${Math.min(99, Math.round(40 + sc * 6))}</b>%</div><div class="fw">同じところ：${why.join('、') || '誕生日'}</div></div>`).join('')}</div>
  <p class="note">有名人の生年月日は、広く公表されている情報（新暦）をもとに、時刻なしで計算しています。似ている度は、同じ結果になった占いの数と重みから出した目安です。</p>`;
}
function secSum(R) {
  const w = R.west, me = R.shichu.me, sm = R.sanmei, ky = R.kyusei;
  const sunS = T.signs[signOf(w.pos.sun)], stem = T.stems[me], center = T.sanmei_ten[sm.ten.center], hon = T.kyusei[ky.hon];
  const sh = R.shibi, su = R.sukuyo, nu = T.num[R.num.life];
  const el = gogyoTally(R), max = Math.max(...el), tot = el.reduce((a, b) => a + b, 0);
  const strong = el.indexOf(max), weak = el.indexOf(Math.min(...el));
  const shibiV = sh ? (sh.main.length ? sh.main.join('・') : '空宮') : '時刻があれば';
  const cards = [
    ['s-west', '西洋占星術', `太陽 ${sunS.name}`, sunS.kw.join('・')],
    ['s-shichu', '四柱推命', `${stem.img}タイプ`, `生まれた日の性質（日干：${stem.name}）`],
    ['s-sanmei', '算命学', `${center.kw[0]}の星`, `心の中心（${center.name}）`],
    ['s-kyusei', '九星気学', hon.name, hon.kw.join('・')],
    ['s-shibi', '紫微斗数', sh ? `${shibiV}の星` : '時刻があれば', sh ? 'あなたの人生の中心の星' : '生まれた時刻が必要です'],
    ['s-sukuyo', '宿曜占星術', su ? su.name : '―', su ? '生まれた日の月の位置' : ''],
    ['s-num', '数秘術', `ライフパス ${R.num.life}`, nu.kw.join('・')]
  ].map(([id, a, v, s]) => `<a class="g7" href="#${id}" style="background-image:linear-gradient(#0b1430cc,#0b1430ee),url(img/${{'s-west':'west','s-shichu':'shichu','s-sanmei':'sanmei','s-kyusei':'kyusei','s-shibi':'shibi','s-sukuyo':'sukuyo','s-num':'num'}[id]}.jpg)"><div class="a">${a}</div><div class="v">${esc(v)}</div><div class="s">${esc(s)}</div></a>`).join('');
  const bars = el.map((v, i) => `<span>${ELN[i]}</span><div class="b"><i class="e${i}" style="width:${Math.round(v / max * 100)}%"></i></div><span>${Math.round(v / tot * 100)}%</span>`).join('');
  const kws = [...new Set([...sunS.kw, ...center.kw, ...hon.kw, ...nu.kw])];
  // 詳しい読み
  const moon = w.moonRange ? null : T.signs[signOf(w.pos.moon)];
  const venS = signOf(w.pos.venus), marS = signOf(w.pos.mars);
  const monT = R.shichu.cols[1].tsuhenZ;
  const shukuTx = su ? T.shuku[su.name.replace('宿', '')] || T.shuku[M.SHUKU[su.shuku]] : '';
  const now = new Date(), age = now.getFullYear() - R.input.y - ((now.getMonth() + 1 < R.input.m || (now.getMonth() + 1 === R.input.m && now.getDate() < R.input.d)) ? 1 : 0);
  const dai = R.shichu.daiun ? R.shichu.daiun.list.filter(x => x.age <= age).pop() : null;
  const tcBr = sm.tenchu, yBr = y => ((y - 4) % 12 + 12) % 12;
  const ty = now.getFullYear(); let nextTc = []; for (let y = ty; y < ty + 13 && nextTc.length < 2; y++) if (tcBr.includes(yBr(y))) nextTc.push(y);
  const tcName = M.BR[tcBr[0]] + M.BR[tcBr[1]];
  const goods = (() => { const d = M.today(R, now).month.dirs.dirs; return Object.keys(d).filter(k => d[k].good); })();
  const ch = (n, title, inner) => `<div class="chap"><h3><span>${n}</span>${title}</h3>${inner}</div>`;
  const detail = [
    ch('一', 'あなたの本質', `<p>${T.el_core[strong]}</p>
      <p>西洋占星術では、太陽が<b>${sunS.name}</b>。${sunS.text}</p>
      <p>四柱推命で生まれた日の性質を見ると、あなたは<b>「${stem.img}」タイプ</b>${term('日干：' + stem.name)}。${first(stem.text)}算命学で心の中心を見ると<b>「${center.kw.join('・')}」の星</b>${term(center.name)}。${center.text}</p>
      <p>九星気学で生まれ年の星を見ると<b>${hon.name}</b>${term('本命星')}。${first(hon.text)}${su ? `宿曜では、生まれた日に月があった場所が<b>${su.name}</b>で、${first(shukuTx)}` : ''}</p>`),
    ch('二', '恋愛・人間関係', `<p>恋愛のスタイルを表す金星は<b>${M.SIGNS[venS]}</b>にあります。${T.venus[venS]}</p>
      ${moon ? `<p>素の気持ちを表す月は<b>${moon.name}</b>。${moon.moon}</p>` : ''}
      <p>${T.el_love[strong]}</p>
      <p class="hint2">気になる人との相性は、下の「相性占い」で見られます。</p>`),
    ch('三', '仕事・才能', `<p>四柱推命で社会での持ち味を見ると、あなたは<b>「${TSU_PLAIN[monT]}」</b>${term('月柱の通変星：' + T.tsuhen[monT].name)}。${T.tsuhen[monT].text}${T.work_tsuhen[monT]}</p>
      <p>行動のスタイルを表す火星は<b>${M.SIGNS[marS]}</b>。${T.mars[marS]}</p>
      ${w.pos.mc !== undefined ? `<p>社会での顔（MC）は<b>${M.SIGNS[signOf(w.pos.mc)]}</b>。キーワードは「${T.signs[signOf(w.pos.mc)].kw.join('・')}」で、これが仕事で目指す姿のヒントになります。</p>` : ''}
      <p>${T.el_work[strong]}数秘術で生年月日から出した数は<b>${R.num.life}</b>${term('ライフパス数')}で、「${nu.kw.join('・')}」を表します。${first(nu.text)}</p>`),
    ch('四', 'お金', `<p>${T.el_money[strong]}</p>
      <p>社会での持ち味（${TSU_PLAIN[monT]}）から見ると、${[0, 1].includes(monT) ? '自分の力で稼ぐ・仲間と稼ぐ' : [2, 3].includes(monT) ? '才能や楽しみをお金に変える' : [4, 5].includes(monT) ? 'お金そのものを扱い、増やす' : [6, 7].includes(monT) ? '責任ある立場で信用を得て稼ぐ' : '知恵や専門知識を生かして稼ぐ'}のが向いている形です。</p>`),
    ch('五', 'いまの運気の流れ', `<p>今年（${ty}年）のテーマは、数秘術で<b>「${R.num.pyear}の年」</b>${term('個人年')}。${T.pyear[R.num.pyear]}</p>
      ${dai ? `<p>四柱推命で10年ごとの運の流れを見ると、${dai.age}歳からの10年は<b>「${TSU_PLAIN[dai.tsuhen]}」の時期</b>${term('大運：' + dai.gz + '・' + T.tsuhen[dai.tsuhen].name)}。${T.tsuhen[dai.tsuhen].text}</p>` : `<p class="hint2">性別を選ぶと、10年ごとの運の流れ（大運）もここに出ます。</p>`}
      <p>算命学では、12年に2年、運気がひと休みする「充電期間」があります${term('天中殺：' + tcName + '天中殺')}。${nextTc[0] === ty ? `<b>今年（${ty}年）がその充電期間</b>です。新しく始めるより、これまでのことを整え、守りを固めるのに向いています。` : `次の充電期間は<b>${nextTc.join('年・')}年</b>。その前に新しいことの土台を作っておくと安心です。`}</p>`),
    ch('六', '気をつけたいこと', `<p>${T.el_caution[strong]}</p>`),
    ch('七', '開運のヒント', `<p>${T.gogyo.weak[weak]}</p>
      <ul class="tips"><li><b>補い色</b>：${T.gogyo.colors[weak]}（少なめの「${ELN[weak]}」の色）</li><li><b>今月の吉方位</b>：${goods.length ? goods.join('・') : '今月はなし（来月以降に）'}</li><li><b>大切な数</b>：${R.num.life}</li><li><b>ラッキーカラー（今日）</b>：${T.gogyo.colors[(M.STEM_EL[M.today(R, now).dgz % 10] + 1) % 5]}</li></ul>`)
  ].join('');
  const body = `<div class="easy"><b>あなたはこんな人</b><p>表の顔は<b>${esc(sunS.kw[0])}</b>、心の中心には<b>${esc(center.kw[0])}</b>、まわりには<b>${esc(hon.kw[0])}</b>と映り、人生のテーマは<b>${esc(nu.kw[0])}</b>。7つの術を合わせると、5つの気（木・火・土・金・水）のうち「${ELP[strong]}」がいちばん強いタイプです。</p></div>
  <p style="margin:4px 0 0">${birthLabel(R)} 生まれ${R.input.place && R.hasTime ? `（${esc(R.input.place)}）` : ''}</p>
  <div class="grid7">${cards}</div>
  ${famousBlock(R)}
  <h3 class="h3">7つの術を合わせた「5つの気」のバランス</h3><p class="hint2" style="margin:0">東洋の占いでは、すべてを木・火・土・金・水の5つの気（五行）で表します。</p>
  <div class="bars">${bars}</div>
  <p>${T.gogyo.strong[strong]}</p>
  <h3 class="h3">7つの術で読む、あなたのこと</h3>
  ${detail}
  <h3 class="h3">あなたを表すことば</h3>${kw(kws)}
  ${R.notes.map(n => `<p class="note">${esc(n)}</p>`).join('')}
  ${how(['四柱推命の8字（または時柱を除いた6字）の五行を1つずつ数え、九星気学の本命星（2点）、紫微斗数の五行局（2点）、西洋占星術の太陽（2点）・月（1点）・ASC（1点）のエレメントを足しています。', '西洋のエレメントは、火→火、地→土、水→水、風→木（八卦で風は木の気）に置きかえる独自の対応です。西洋には「金」にあたるものがないため、金はやや少なめに出やすくなります。', '「本質」「恋愛」「仕事」などの読みは、いちばん強い五行、西洋占星術の金星・火星・月・MC、四柱推命の月柱の通変星と大運、算命学の天中殺、数秘術のライフパス数と個人年を組み合わせています。', '天中殺の年は、年の干支の十二支で判定しています（立春で切り替え）。'])}`;
  return sec('s-sum', '7つの命術のまとめ', '', '', body, 'sum');
}


/* 相性占い */
const PKEY = 'meijutsu-pair-v1';
const KY_EL = [null, 4, 2, 0, 0, 2, 3, 3, 2, 1];
function elRel(a, b) { if (a === b) return '比和'; if ((a + 1) % 5 === b) return '我生'; if ((b + 1) % 5 === a) return '生我'; if ((a + 2) % 5 === b) return '我剋'; return '剋我'; }
const numBase = n => ({ 11: 2, 22: 4, 33: 6 })[n] || n;
const numGroup = n => [1, 5, 7].includes(n) ? 0 : [2, 4, 8].includes(n) ? 1 : 2;
const lvStar = (v, t) => v <= t[0] ? 1 : v <= t[1] ? 2 : v <= t[2] ? 3 : v <= t[3] ? 4 : 5;
function pairCalc(A, B) {
  const P = T.pair, out = [];
  // 宿曜
  let sk = null; if (A.sukuyo && B.sukuyo) { const r = M.sankuRel(A.sukuyo.shuku, B.sukuyo.shuku); sk = { r, score: T.sanku[r].score }; out.push(['宿曜占星術', `「${SANKU_PLAIN[r]}」${term(M.SHUKU[A.sukuyo.shuku] + '宿 × ' + M.SHUKU[B.sukuyo.shuku] + '宿・' + r)}`, P.sanku[r], sk.score * 2]); }
  // 四柱推命
  const a = A.shichu.me, b = B.shichu.me;
  const stRel = Math.abs(a - b) === 5 ? '干合' : elRel(M.STEM_EL[a], M.STEM_EL[b]);
  const stS = { 干合: 3, 比和: 1, 我生: 1, 生我: 2, 我剋: -1, 剋我: -1 }[stRel];
  out.push(['四柱推命', `生まれた日の性質 ${T.stems[a].img} × ${T.stems[b].img}：「${{ 干合: '強く惹かれ合う', 比和: '似た者どうし', 我生: 'あなたが支える', 生我: '相手が支えてくれる', 我剋: 'あなたがリードする', 剋我: '相手がリードする' }[stRel]}」${term('日干 ' + M.STEM[a] + '×' + M.STEM[b])}`, P.stem[stRel], stS]);
  // 九星
  const kr = elRel(KY_EL[A.kyusei.hon], KY_EL[B.kyusei.hon]), kyS = { 比和: 1, 我生: 1, 生我: 1, 我剋: -1, 剋我: -1 }[kr];
  out.push(['九星気学', `生まれ年の星 ${T.kyusei[A.kyusei.hon].name} × ${T.kyusei[B.kyusei.hon].name}：「${{ 比和: '似た者どうし', 我生: 'あなたが支える', 生我: '相手が支えてくれる', 我剋: 'あなたがリードする', 剋我: '相手がリードする' }[kr]}」`, P.kyusei[kr], kyS]);
  // 西洋
  const sa = signOf(A.west.pos.sun), sb = signOf(B.west.pos.sun), dd = ((sb - sa) % 12 + 12) % 12, di = Math.min(dd, 12 - dd);
  const suS = [1, 0, 1, -1, 2, 0, 1][di];
  out.push(['西洋占星術', `星座 ${M.SIGNS[sa]} × ${M.SIGNS[sb]}：「${['同じ星座', 'となりの星座', '話が合う星座', '刺激し合う星座', '気が合う星座', '学び合う星座', '正反対の星座'][di]}」`, P.sun[di], suS]);
  // 数秘
  const la = numBase(A.num.life), lb = numBase(B.num.life), ga = numGroup(la), gb = numGroup(lb);
  const nuS = A.num.life === B.num.life ? 2 : ga === gb ? 1 : 0;
  const nuT = A.num.life === B.num.life ? P.num.same : ga === gb ? P.num.group.replace('{g}', P.num.groups[ga]) : P.num.diff.replace('{a}', P.num.groups[ga]).replace('{b}', P.num.groups[gb]);
  out.push(['数秘術', `生まれの数 ${A.num.life} × ${B.num.life}`, nuT, nuS]);
  // 算命
  const same = A.sanmei.tenchu[0] === B.sanmei.tenchu[0];
  const tn = x => M.BR[x.sanmei.tenchu[0]] + M.BR[x.sanmei.tenchu[1]];
  out.push(['算命学', `${same ? '運気の波が同じタイプ' : '運気の波が違うタイプ'}${term(tn(A) + '天中殺 × ' + tn(B) + '天中殺')}`, same ? P.tenchu.same : P.tenchu.diff, same ? 1 : 0]);
  const total = out.reduce((s, x) => s + x[3], 0);
  const pct = Math.max(15, Math.min(99, Math.round(52 + total * 4)));
  const skS = sk ? sk.score : 0;
  const cats = {
    '恋愛・結婚': clampP(55 + (skS * 1.5 + stS + suS) * 7),
    '友情・仲間': clampP(55 + (skS + nuS + kyS + suS) * 7),
    '仕事・協力': clampP(55 + (skS + (sk && sk.r === '成' ? 2 : 0) + kyS + (same ? 1 : 0) + (['比和', '我生', '生我', '干合'].includes(stRel) ? 1 : 0)) * 8)
  };
  return { out, pct, cats, msg: P.total.find(x => pct >= x[0])[1] };
}
function pairForm() {
  let list = []; try { list = JSON.parse(localStorage.getItem(PKEY) || '[]'); } catch (_) {}
  const yo = (from, to, sel) => { let h = ''; for (let i = from; i <= to; i++) h += `<option value="${i}"${i === sel ? ' selected' : ''}>${i}</option>`; return h; };
  return `<form id="pf" class="pf"><div class="pfrow"><label>お相手の生年月日</label><span><select id="py">${yo(1900, 2100, 1990)}</select> 年 <select id="pm">${yo(1, 12, 1)}</select> 月 <select id="pd">${yo(1, 31, 1)}</select> 日</span></div>
   <div class="pfrow"><label>呼び名<small>（任意）</small></label><input type="text" id="pn" maxlength="20" placeholder="例：パートナー、Aさん"></div>
   <button class="btn" type="submit">相性を占う</button></form>
   ${list.length ? `<div class="plist"><small>前に占った相手：</small>${list.map((p, i) => `<button type="button" class="pchip" data-pi="${i}">${esc(p.n || 'お相手')}（${p.y}/${p.m}/${p.d}）</button>`).join('')}</div>` : ''}
   <div id="pairOut"></div>`;
}
function pairRender(p) {
  const A = CUR && CUR.R; if (!A) return;
  const B = M.compute({ y: p.y, m: p.m, d: p.d });
  const r = pairCalc(A, B), who = esc(p.n || 'お相手');
  $('#pairOut').innerHTML = `<div class="pres">
   <div class="phead"><div class="ring" style="--p:${r.pct}"><b>${r.pct}<small>%</small></b></div>
    <div><div class="pwho">あなた × ${who}</div><div class="psub">${p.y}年${p.m}月${p.d}日生まれ</div><p class="pmsg">${r.msg}</p></div></div>
   <div class="cats pc3">${Object.entries(r.cats).map(([n, v]) => ptBar(n, v)).join('')}</div>
   <p class="legend">◎ とても良い　〇 良い　― ふつう（良くも悪くもない）　△ 気をつけたい</p>
   <ul class="plist2">${r.out.map(([art, rel, tx, sc]) => `<li><div class="pa"><b>${art}</b><span class="${sc > 0 ? 'up' : sc < 0 ? 'dn' : ''}">${sc > 1 ? '◎<small>とても良い</small>' : sc > 0 ? '〇<small>良い</small>' : sc < 0 ? '△<small>気をつけたい</small>' : '―<small>ふつう</small>'}</span></div><div><div class="prel">${rel}</div><p>${tx}</p></div></li>`).join('')}</ul>
   ${how(['相性のパーセントは、宿曜（三九の秘法）・四柱推命（日干どうしの五行と干合）・九星気学（本命星の五行）・西洋占星術（太陽星座の角度）・数秘術（ライフパス数）・算命学（天中殺のグループ）の6つの点数を足して出しています。', '恋愛・友情・仕事の点数は、6つの術のうちその分野に関わりの深いものの点数を重みづけして100点満点にしています。', '◎〇はプラス、△は気をつけたい関係、―（ふつう）は良くも悪くもなく、相性の点数を上げも下げもしない関係です。', 'お相手は生年月日だけで計算しています（時刻は使いません）。お相手の情報は、この端末の外には送りません。'])}</div>`;
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'pf') return; e.preventDefault();
  const p = { y: +$('#py').value, m: +$('#pm').value, d: +$('#pd').value, n: $('#pn').value.trim() };
  try { if ($('#keep').checked) { let l = JSON.parse(localStorage.getItem(PKEY) || '[]'); l = [p, ...l.filter(x => !(x.y === p.y && x.m === p.m && x.d === p.d))].slice(0, 6); localStorage.setItem(PKEY, JSON.stringify(l)); } } catch (_) {}
  pairRender(p);
});
document.addEventListener('click', e => {
  const c = e.target.closest('.pchip'); if (!c) return;
  const l = JSON.parse(localStorage.getItem(PKEY) || '[]'), p = l[+c.dataset.pi]; if (!p) return;
  $('#py').value = p.y; $('#pm').value = p.m; $('#pd').value = p.d; $('#pn').value = p.n || ''; pairRender(p);
});
function secAisho() {
  return sec('s-aisho', '相性占い', '6つの術で見る、ふたりの相性', '気になる人の生年月日を入れるだけで、6つの占いでふたりの相性を見ます。恋人・夫婦・友だち・仕事仲間など、どんな関係でも使えます。', pairForm(), 'aisho');
}

/* 西洋占星術 */
function secWest(R) {
  const w = R.west, rows = [];
  const keys = ['sun', 'moon', 'asc', 'mc', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  for (const b of keys) {
    if (w.pos[b] === undefined) continue;
    const l = w.pos[b], s = signOf(l);
    let sign = M.SIGNS[s], dg = deg(l);
    if (b === 'moon' && w.moonRange) { sign = `${M.SIGNS[w.moonRange[0]]}か${M.SIGNS[w.moonRange[1]]}`; dg = '時刻で変わる'; }
    else if (b === 'moon' && !R.hasTime) dg = '約' + Math.floor(l % 30) + '°';
    const hs = w.houseOf && b !== 'asc' && b !== 'mc' ? `${w.houseOf(l)}室` : '';
    rows.push(`<tr><th>${M.BODY_JA[b]}${w.retro[b] ? ' <small title="逆行">℞</small>' : ''}</th><td>${sign}</td><td>${dg}</td>${w.houses ? `<td>${hs}</td>` : ''}<td><small>${T.bodies[b].split('：')[1]}</small></td></tr>`);
  }
  const sun = T.signs[signOf(w.pos.sun)];
  const moon = w.moonRange ? null : T.signs[signOf(w.pos.moon)];
  const asc = w.pos.asc !== undefined ? T.signs[signOf(w.pos.asc)] : null;
  const ELW = ['火', '地', '風', '水'], MOW = ['活動', '不動', '柔軟'];
  const emax = Math.max(...w.el, 1), mmax = Math.max(...w.mo, 1);
  const ebars = w.el.map((v, i) => `<span>${ELW[i]}</span><div class="b"><i class="e${[1, 2, 0, 4][i]}" style="width:${v / emax * 100}%"></i></div><span>${v}</span>`).join('');
  const mbars = w.mo.map((v, i) => `<span>${MOW[i]}</span><div class="b"><i class="e3" style="width:${v / mmax * 100}%"></i></div><span>${v}</span>`).join('');
  const eTop = ELW[w.el.indexOf(Math.max(...w.el))], mTop = MOW[w.mo.indexOf(Math.max(...w.mo))];
  const asp = w.aspects.filter(a => ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'asc', 'mc'].includes(a.a) && ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'asc', 'mc'].includes(a.b)).slice(0, 6);
  const body = `<div class="big"><div class="seal">${sun.name.replace('座', '')}<br><small style="font-size:13px">座</small></div><div class="bt"><h3>太陽は${sun.name}</h3><p>${sun.el}のサイン・${sun.mode}宮</p>${kw(sun.kw)}</div></div>
  ${easy(`表の顔（太陽）は<b>${sun.name}</b>：${sun.kw.join('・')}${moon ? `。素の気持ち（月）は<b>${moon.name}</b>：${moon.kw.join('・')}` : ''}${asc ? `。第一印象（ASC）は<b>${asc.name}</b>` : ''}。`)}
  <p>${sun.text}</p>
  ${w.sunEdge && !R.hasTime ? `<p class="warn">生まれた日に太陽が${M.SIGNS[w.sunEdge[0]]}から${M.SIGNS[w.sunEdge[1]]}へ移っています。時刻によって太陽星座が変わるので、わかれば時刻を入れてみてください（ここでは正午で計算）。</p>` : ''}
  <h3 style="font-size:17px;margin:14px 0 2px">月（素の気持ち）${moon ? `は${moon.name}` : ''}</h3>
  <p style="margin:2px 0">${moon ? moon.moon : `生まれた日のうちに月が${M.SIGNS[w.moonRange[0]]}から${M.SIGNS[w.moonRange[1]]}へ移っています。時刻がわかると、どちらか決まります。`}</p>
  ${asc ? `<h3 style="font-size:17px;margin:14px 0 2px">ASC（第一印象）は${asc.name}</h3><p style="margin:2px 0">${asc.asc}</p>` : `<p class="note">生まれた時刻を入れると、ASC（上昇点）とハウス（12の部屋）も出ます。</p>`}
  ${more('天体の位置・エレメント・アスペクトをくわしく見る', `<h3 style="font-size:17px;margin:14px 0 2px">天体の位置</h3>
  <div class="scroll"><table class="t"><tr><th>天体</th><th>星座</th><th>度数</th>${w.houses ? '<th>ハウス</th>' : ''}<th>表すもの</th></tr>${rows.join('')}</table></div>
  ${w.houses ? `<p style="font-size:13.5px;margin:4px 0">ハウス：${T.houses.map((h, i) => `${i + 1}室＝${h}`).join('、')}</p>` : ''}
  <h3 style="font-size:17px;margin:14px 0 2px">エレメントと区分</h3>
  <div class="bars">${ebars}</div><div class="bars">${mbars}</div>
  <p style="margin:4px 0">いちばん多いのは<b>${eTop}</b>（${T.elements_west[eTop]}）と<b>${mTop}</b>（${T.modes_west[mTop]}）です。</p>
  ${asp.length ? `<h3 style="font-size:17px;margin:14px 0 2px">目立つアスペクト（天体どうしの角度）</h3><ul style="margin:4px 0;padding-left:20px">${asp.map(a => `<li><b>${M.BODY_JA[a.a].replace(/（.*）/, '')}と${M.BODY_JA[a.b].replace(/（.*）/, '')}</b>：${a.name.replace(/（.*）/, '')}（誤差${a.orb.toFixed(1)}°）— ${T.aspects[a.type]}</li>`).join('')}</ul>` : ''}`)}
  ${how(['トロピカル方式（春分点を牡羊座0°とする方式）。', '天体の位置は自前の天文計算（太陽はVSOP87、月はMeeusの式、惑星はNASA JPLの近似軌道要素）。JPLの天体暦と比べて太陽0.001°、月0.02°、惑星0.02〜0.16°程度の差です。', R.hasTime ? 'ハウスはプラシーダス方式。' : '時刻がないので正午で計算し、月は1日の動きを見ています。', 'アスペクトの許容度（オーブ）は太陽・月を含むもの8°、それ以外6°。', '出生時刻は日本時間として扱います（1948〜51年のサマータイム期間は1時間戻します）。'])}`;
  return sec('s-west', '西洋占星術', '星座で見る性格', '生まれた瞬間の空の配置から、性格や才能を読む占星術です。', body, 'west');
}

/* 四柱推命 */
function secShichu(R) {
  const S = R.shichu, me = S.me, st = T.stems[me];
  const order = [3, 2, 1, 0];
  const row = (label, f) => `<tr><th>${label}</th>${order.map(i => { const c = S.cols[i]; return c.unknown ? '<td class="un">―</td>' : `<td>${f(c)}</td>`; }).join('')}</tr>`;
  const table = `<div class="scroll"><table class="t mei"><tr><th></th>${order.map(i => `<th>${S.cols[i].label}</th>`).join('')}</tr>
   <tr><th>天干</th>${order.map(i => { const c = S.cols[i]; return c.unknown ? '<td class="gz un">?</td>' : `<td class="gz">${M.STEM[c.stem]}</td>`; }).join('')}</tr>
   <tr><th>地支</th>${order.map(i => { const c = S.cols[i]; return c.unknown ? '<td class="gz un">?</td>' : `<td class="gz">${M.BR[c.br]}</td>`; }).join('')}</tr>
   ${row('蔵干', c => c.zokan.map(z => M.STEM[z]).join(''))}
   ${row('通変星', c => c.tsuhen === null ? '<small>日干（自分）</small>' : T.tsuhen[c.tsuhen].name)}
   ${row('蔵干通変星', c => T.tsuhen[c.tsuhenZ].name)}
   ${row('十二運', c => T.juniun[c.juniun].name)}
  </table></div>`;
  const elmax = Math.max(...S.el, 1);
  const bars = S.el.map((v, i) => `<span>${ELN[i]}</span><div class="b"><i class="e${i}" style="width:${v / elmax * 100}%"></i></div><span>${v}</span>`).join('');
  const ts = [...new Set(S.cols.filter(c => !c.unknown && c.tsuhen !== null).map(c => c.tsuhen))];
  const mon = S.cols[1];
  const dai = S.daiun ? `<h3 style="font-size:17px;margin:14px 0 2px">大運（10年ごとの運の流れ）</h3><p style="margin:2px 0;font-size:14px">${S.daiun.forward ? '順行' : '逆行'}・${S.daiun.start}歳から</p>
   <div class="scroll"><table class="t mei"><tr>${S.daiun.list.map(x => `<th>${x.age}歳〜</th>`).join('')}</tr><tr>${S.daiun.list.map(x => `<td style="font-family:var(--mi);font-size:18px;font-weight:700">${x.gz}</td>`).join('')}</tr><tr>${S.daiun.list.map(x => `<td><small>${T.tsuhen[x.tsuhen].name}<br>${T.juniun[x.juniun].name}</small></td>`).join('')}</tr></table></div>` : `<p class="note">性別を選ぶと、10年ごとの運の流れ（大運）も出ます。</p>`;
  const edge = !R.hasTime && (M._.jstDay(R.pillars.setsuStart) === R.jdn || M._.jstDay(R.pillars.setsuNext) === R.jdn);
  const body = `<div class="big"><div class="seal">${st.name}</div><div class="bt"><h3>あなたは「${st.img}」タイプ</h3><p>生まれた日の性質${term('日干：' + st.name + '（' + st.read + '）')}・5つの気では${ELN[M.STEM_EL[me]]}</p></div></div>
  ${easy(`あなたは<b>${st.img}</b>のような人。社会では「${TSU_PLAIN[mon.tsuhenZ]}」の持ち味が出やすく、${first(T.tsuhen[mon.tsuhenZ].text)}`)}
  <p>${st.text}</p>
  ${edge ? `<p class="warn">節入り（月の変わり目）の日の生まれです。生まれた時刻によって月柱（や年柱）が変わるので、わかれば時刻を入れてください。ここでは正午で計算しています。</p>` : ''}
  ${more('命式・五行・大運をくわしく見る', `<h3 style="font-size:17px;margin:14px 0 2px">命式</h3>${table}
  <p style="font-size:14px;margin:4px 0">社会での持ち味は<b>「${TSU_PLAIN[mon.tsuhenZ]}」</b>${term('月柱の通変星：' + T.tsuhen[mon.tsuhenZ].name)}：${T.tsuhen[mon.tsuhenZ].text}</p>
  ${ts.length ? `<ul style="margin:6px 0;padding-left:20px;font-size:14.5px">${ts.map(t => `<li><b>${T.tsuhen[t].name}</b>：${T.tsuhen[t].text}</li>`).join('')}</ul>` : ''}
  <p style="font-size:14.5px;margin:6px 0">日柱の十二運<b>「${T.juniun[S.cols[2].juniun].name}」</b>：${T.juniun[S.cols[2].juniun].text}</p>
  <h3 style="font-size:17px;margin:14px 0 2px">五行のバランス</h3><div class="bars">${bars}</div>
  <p style="font-size:14px;margin:4px 0">空亡：${S.kuubou.map(b => M.BR[b]).join('')}（算命学の天中殺と同じもの）</p>
  ${dai}`)}
  ${how(['年柱は立春、月柱は節入り（日本時間・分単位）で切り替えます。', '日柱は0時で切り替えます。23時台の生まれは時柱を翌日の子の刻として出します。', '蔵干の通変星は本気（いちばん強い蔵干）で出しています。', '十二運は陽干順行・陰干逆行の方式です。', '大運の始まりの年齢は、生まれた時から次（逆行は前）の節入りまでの日数を3で割って四捨五入しています。', '真太陽時（生まれた土地の経度による時差）の補正はしていません。'])}`;
  return sec('s-shichu', '四柱推命', '生まれた日の性質と運の流れ', '生まれた年・月・日・時を干支で表した「命式」から、性格や運の流れを読む中国の命術です。', body, 'shichu');
}

/* 算命学 */
function secSanmei(R) {
  const S = R.sanmei, TEN = T.sanmei_ten, J = T.juniun;
  const cell = (cls, label, star) => `<div class="${cls}"><small>${label}</small><b>${star}</b></div>`;
  const grid = `<div class="jintai">
   <div class="blank"></div>${cell('', '頭（北）', TEN[S.ten.north].name)}${cell('sub', '左肩・初年', J[S.twelve.young].sanmei)}
   ${cell('', '右手（西）', TEN[S.ten.west].name)}${cell('main', '胸（中央）', TEN[S.ten.center].name)}${cell('', '左手（東）', TEN[S.ten.east].name)}
   ${cell('sub', '右足・晩年', J[S.twelve.old].sanmei)}${cell('', '腹（南）', TEN[S.ten.south].name)}${cell('sub', '左足・中年', J[S.twelve.middle].sanmei)}
  </div>`;
  const c = TEN[S.ten.center];
  const tc = M.BR[S.tenchu[0]] + M.BR[S.tenchu[1]], tt = T.tenchu[tc];
  const others = [...new Set([S.ten.north, S.ten.east, S.ten.west, S.ten.south].filter(x => x !== S.ten.center))];
  const body = `<div class="big"><div class="seal s">${c.name.replace('星', '')}<br>星</div><div class="bt"><h3>心の中心は「${c.kw[0]}」の星</h3><p>${term(c.name)}</p>${kw(c.kw)}</div></div>
  ${easy(`心の中心にあるのは<b>「${c.kw.join('・')}」</b>の星。${first(c.text)}運気がひと休みする充電期間（天中殺）は<b>${tt.period.split('と、')[0]}</b>です。`)}
  <p>${c.text}</p>
  ${more('人体星図・十二大従星をくわしく見る', `<h3 style="font-size:17px;margin:14px 0 2px">人体星図</h3>${grid}
  ${others.length ? `<ul style="margin:6px 0;padding-left:20px;font-size:14.5px">${others.map(t => `<li><b>${TEN[t].name}</b>（${TEN[t].kw.join('・')}）</li>`).join('')}</ul>` : ''}
  <p style="font-size:14.5px;margin:8px 0 2px"><b>十二大従星</b>（人生の3つの時期のエネルギー）</p>
  <ul style="margin:2px 0;padding-left:20px;font-size:14.5px"><li>初年期 <b>${J[S.twelve.young].sanmei}</b>：${J[S.twelve.young].text}</li><li>中年期 <b>${J[S.twelve.middle].sanmei}</b>：${J[S.twelve.middle].text}</li><li>晩年期 <b>${J[S.twelve.old].sanmei}</b>：${J[S.twelve.old].text}</li></ul>`)}
  <h3 style="font-size:17px;margin:14px 0 2px">天中殺は「${tc}天中殺」</h3>
  <p style="margin:2px 0">${tt.text}</p><p style="font-size:14px;margin:4px 0">天中殺の時期：${tt.period}</p>
  <p class="note">天中殺は「悪いことが起こる時期」ではなく、自分の力だけで新しく始めるより、これまでの積み重ねを整えるのに向いた時期と考えられています。怖がる必要はありません。</p>
  <p style="font-size:13.5px;margin:4px 0">陰占：${S.inYin.join('・')}（年・月・日）／蔵干：${M.STEM[S.zokan.year]}・${M.STEM[S.zokan.month]}・${M.STEM[S.zokan.day]}（節入りから${R.pillars.daysFromSetsu}日目）</p>
  ${how(['年・月・日の干支（陰占）から人体星図（陽占）を出します。時刻は使いません。', '蔵干は節入りの日を1日目として数えた日数で選ぶ「二十八元」の方式です。', '十大主星の位置：頭＝年干、胸＝月支の蔵干、腹＝月干、左手＝年支の蔵干、右手＝日支の蔵干（それぞれ日干との関係）。', '十二大従星：初年＝年支、中年＝月支、晩年＝日支（日干との関係）。'])}`;
  return sec('s-sanmei', '算命学', '心の星と運気の充電期間', '干支をもとに日本で独自に体系化された命術で、生まれ持った星の配置を「人体星図」で表します。', body, 'sanmei');
}

/* 九星気学 */
function secKyusei(R, D) {
  const K = R.kyusei, h = T.kyusei[K.hon], g = T.kyusei[K.getsu];
  const b = M.board(K.hon);
  const order = ['南東', '南', '南西', '東', '中', '西', '北東', '北', '北西'];
  const yb = `<div class="compass" style="transform:none">${order.map(k => `<div class="${k === '中' ? 'c' : ''}"><b>${k === '中' ? '中央' : k}</b>${'〇一二三四五六七八九'[b[k]]}</div>`).join('')}</div>`;
  const body = `<div class="big"><div class="seal s">${h.name.slice(0, 2)}<br>${h.name.slice(2)}</div><div class="bt"><h3>生まれ年の星は${h.name}</h3><p>${term('本命星')}　生まれ月の星は${g.name}${term('月命星')}</p>${kw(h.kw)}</div></div>
  ${easy(`生まれ年の星は<b>${h.name}</b>。${first(h.text)}`)}
  <p>${h.text}</p>
  <p style="font-size:14.5px"><b>月命星 ${g.name}</b>：内面や子どものころの性質を表すとされます。キーワードは「${g.kw.join('・')}」。</p>
  ${more('生まれ年の盤を見る', `<p style="font-size:13px;margin:0;color:var(--sub)">九星の盤は伝統的に南を上に描きます（上が南）。${h.name}が中央です。</p>${yb}`)}
  <p style="font-size:14.5px">今月の吉方位は「今日の運勢」に出しています。</p>
  ${how(['本命星は立春で年が切り替わります。', '月命星は節入りで切り替わり、本命星のグループ（一四七・二五八・三六九）で寅月の星を決めて1か月ごとに1つずつ下げています。', '盤は中央の星から「中→北西→西→北東→南→北→南西→東→南東」の順に星を飛ばしています。'])}`;
  return sec('s-kyusei', '九星気学', '生まれ年の星と方位', '生まれ年の星から性格を読み、星の巡りから良い方位や時期を見る、日本で広く親しまれている占いです。', body, 'kyusei');
}

/* 紫微斗数 */
function secShibi(R) {
  const S = R.shibi;
  if (!S) return sec('s-shibi', '紫微斗数', '人生の分野ごとの星', '旧暦の生年月日と生まれた時刻から「命盤」を作り、12の宮に並ぶ星で人生の各分野を読む中国の命術です。', `<p class="warn">紫微斗数は、生まれた時刻がないと命盤が作れません。時刻がわかる方は、上の入力欄で「生まれた時刻」を選んでもう一度占ってください。だいたいの時刻（2時間ごとの区切り）がわかれば十分です。</p>`, 'shibi');
  const pos = { 5: [0, 0], 6: [0, 1], 7: [0, 2], 8: [0, 3], 4: [1, 0], 9: [1, 3], 3: [2, 0], 10: [2, 3], 2: [3, 0], 1: [3, 1], 0: [3, 2], 11: [3, 3] };
  const huaTag = n => S.hua[n] ? `<span class="hua ${S.hua[n]}">${S.hua[n]}</span>` : '';
  const cells = S.palaces.map(p => {
    const [r, c] = pos[p.br]; const dai = S.dai ? S.dai.find(x => x.br === p.br) : null;
    return `<div class="p${p.br === S.ming ? ' ming' : ''}" style="grid-row:${r + 1};grid-column:${c + 1}"><div class="pn">${p.name}${p.shin ? '<span class="shin">身</span>' : ''}</div>
     <div class="st">${p.stars.map(s => s + huaTag(s)).join(' ') || '<span style="color:#bbb;font-weight:400">―</span>'}</div>
     <div class="ax">${p.aux.map(s => s + huaTag(s)).join(' ')}</div>
     ${dai ? `<span class="age">${dai.from}〜${dai.to}</span>` : ''}<span class="gz">${M.STEM[p.stem]}${M.BR[p.br]}</span></div>`;
  }).join('');
  const lu = S.lunar;
  const ctr = `<div class="ctr"><b>${S.kyokuName}</b><div>${S.yearGZ}年 ${lu.leap ? '閏' : ''}${lu.m}月${lu.d}日生まれ</div><div>命宮 ${M.BR[S.ming]}・身宮 ${M.BR[S.shin]}</div></div>`;
  const main = S.main.length ? S.main : S.borrowed;
  const desc = main.map(n => `<li><b>${n}</b>${S.hua[n] ? `（${T.shibi._hua[S.hua[n]].split('：')[0]}）` : ''}：${T.shibi[n]}</li>`).join('');
  const hua = Object.entries(S.hua).map(([n, h]) => { const p = S.palaces.find(x => x.stars.includes(n) || x.aux.includes(n)); return `<li>${T.shibi._hua[h]} … <b>${n}</b>${p ? `（${p.name}＝${T.shibi._palace[p.name]}）` : ''}</li>`; }).join('');
  const body = `<div class="big"><div class="seal s">${(S.main.length ? S.main : ['空宮']).join('<br>')}</div><div class="bt"><h3>あなたの中心の星は${S.main.length ? S.main.join('・') : 'なし（空宮）'}</h3><p>${S.kyokuName}・命宮は${M.BR[S.ming]}の宮</p></div></div>
  ${easy(`人生の中心を表す場所（命宮）にある星は<b>${main.join('・') || '空宮'}</b>。${main.length ? first(T.shibi[main[0]]) : ''}`)}
  ${S.main.length ? '' : `<p>${T.shibi._empty}（向かいの星：${(S.borrowed || []).join('・') || 'なし'}）</p>`}
  <ul style="margin:6px 0;padding-left:20px">${desc}</ul>
  <h3 style="font-size:17px;margin:14px 0 2px">命盤</h3>
  <div class="meiban">${cells}${ctr}</div>
  <p style="font-size:12.5px;color:var(--sub);margin:0">太字は14の主星、茶色は補佐の星（文昌・文曲・左輔・右弼）。色つきの小さな字は四化。${S.dai ? '左下の数字は大限（10年ごとの運）の年齢です。' : ''}</p>
  ${more('生まれ年の四化を見る', `<ul style="margin:4px 0;padding-left:20px;font-size:14.5px">${hua}</ul>`)}
  ${S.dai ? '' : `<p class="note">性別を選ぶと、10年ごとの運の流れ（大限）も命盤に出ます。</p>`}
  ${how(['旧暦は日本の旧暦（天保暦の方式、日本時間）で出しています。中国の農暦と1日ずれる月があります。', '年の干支は旧暦の正月で切り替えます。23時台の生まれは翌日の子の刻として扱います。', '閏月生まれは、15日までをその月、16日以降を翌月として扱います。', '命宮は寅の宮から生まれ月の数だけ進み、生まれた時刻の数だけ戻した宮。五行局は命宮の干支の納音で決めています。', '四化の表は一般的なもの（庚年は太陽・武曲・太陰・天同）を使っています。流派によって一部の星が違います。'])}`;
  return sec('s-shibi', '紫微斗数', '人生の分野ごとの星', '旧暦の生年月日と生まれた時刻から「命盤」を作り、12の宮に並ぶ星で人生の各分野を読む中国の命術です。', body, 'shibi');
}

/* 宿曜 */
function secSukuyo(R, D) {
  const S = R.sukuyo; if (!S) return '';
  const name = M.SHUKU[S.shuku], tx = T.shuku[name];
  const rel = D.shukuRel ? T.sanku[D.shukuRel] : null;
  // 相性の早見（自分の宿から見た 27 宿の関係）
  const groups = {}; for (let i = 0; i < 27; i++) { const r = M.sankuRel(S.shuku, i); (groups[r] = groups[r] || []).push(M.SHUKU[i]); }
  const order = ['栄', '親', '友', '成', '安', '衰', '危', '壊', '命', '業', '胎'];
  const body = `<div class="big"><div class="seal">${name}<br><small style="font-size:13px">宿</small></div><div class="bt"><h3>あなたの宿は${name}宿</h3><p>生まれた日に月があった場所${term('本命宿')}・${lunarJa(R.lunar)}生まれ</p></div></div>
  ${easy(`生まれた日に月があった場所は<b>${name}宿</b>。${first(tx)}`)}
  <p>${tx}</p>
  ${rel ? `<p style="font-size:14.5px">今日は<b>${M.SHUKU[D.shuku]}宿</b>の日で、あなたから見て<b>「${rel.name}」</b>の関係。${rel.day}</p>` : ''}
  ${more('相性の早見表（三九の秘法）を見る', `<div class="scroll"><table class="t"><tr><th>関係</th><th>相手の宿</th><th>どんな関係？</th></tr>${order.map(k => `<tr><th>${k}</th><td>${groups[k].map(x => x + '宿').join('・')}</td><td><small>${T.sanku[k].text}</small></td></tr>`).join('')}</table></div>`)}
  ${how(['旧暦の各月1日の宿（1月＝室、2月＝奎 … 12月＝虚）から、生まれた日の数だけ進めます。閏月は前の月と同じ扱いです。', '27宿（牛宿を除く）の方式です。旧暦は日本の旧暦（天保暦の方式）を使っています。', '凌犯期間（吉凶が入れ替わる期間）はまだ反映していません。'])}`;
  return sec('s-sukuyo', '宿曜占星術', '生まれた日の月で見る性格', '月の通り道を27に分けた「宿」で性格や相性を読む、インド生まれで空海が日本に伝えたとされる占星術です。', body, 'sukuyo');
}

/* 数秘術 */
function secNum(R) {
  const N = R.num, L = T.num[N.life], B = T.num[N.birth];
  const nameBlock = N.expr ? `<h3 style="font-size:17px;margin:14px 0 2px">名前の数（${esc(N.name)}）</h3>
   <ul style="margin:4px 0;padding-left:20px;font-size:14.5px"><li>運命数（名前のすべての文字）<b>${N.expr}</b>：${T.num[N.expr].kw.join('・')}</li>${N.soul ? `<li>魂の数（母音）<b>${N.soul}</b>：${T.num[N.soul].kw.join('・')}</li>` : ''}${N.pers ? `<li>人格数（子音）<b>${N.pers}</b>：${T.num[N.pers].kw.join('・')}</li>` : ''}</ul>`
    : `<p class="note">名前のローマ字を入れると、運命数・魂の数・人格数も出ます。</p>`;
  const body = `<div class="big"><div class="seal" style="font-size:40px">${N.life}</div><div class="bt"><h3>あなたの数は${N.life}</h3><p>生年月日の数字をすべて足した合計${N.sum}から</p>${kw(L.kw)}</div></div>
  ${easy(`生年月日から出したあなたの数は<b>${N.life}</b>${term('ライフパス数')}。${first(L.text)}`)}
  <p>${L.text}</p>
  <p style="font-size:14.5px"><b>誕生数 ${N.birth}</b>（生まれた日の数）：${B.kw.join('・')}。${B.text.split('。')[0]}。</p>
  <p style="font-size:14.5px"><b>今年の個人年 ${N.pyear}</b>：${T.pyear[N.pyear]}</p>
  ${nameBlock}
  ${how(['ライフパス数は、生年月日の数字を1けたずつすべて足し、1けたになるまで足し続けます。途中で11・22・33になったら止めます（マスターナンバー）。', '名前はピタゴラス式（A=1 … I=9、J=1 …）。母音はA・E・I・O・Uです。', '個人年＝生まれた月と日＋今年の数を1けたにしたものです。'])}`;
  return sec('s-num', '数秘術', '生年月日の数で見る性格', '生年月日や名前を数に置きかえ、その数が持つ意味から性格や運の流れを読む、西洋で発展した占いです。', body, 'num');
}

/* ---------- 起動 ---------- */
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.y) { writeForm(s); run(s, false); } } catch (_) {}
// 日付が変わったら今日の運勢を出し直す（開いたままのとき）
let lastDay = new Date().getDate();
setInterval(() => { const d = new Date().getDate(); if (d !== lastDay) { lastDay = d; if ($('#result').classList.contains('show')) run(readForm(), false); } }, 60000);
// テスト用：?test=1&y=..&m=..
const q = new URLSearchParams(location.search);
if (q.get('test')) { const o = { y: +q.get('y') || 1985, m: +q.get('m') || 11, d: +q.get('d') || 2 }; if (q.get('h')) { o.h = +q.get('h'); o.mi = +q.get('mi') || 0; } if (q.get('pl')) o.pl = +q.get('pl'); if (q.get('sex')) o.sex = q.get('sex'); if (q.get('name')) o.name = q.get('name'); writeForm(o); run(o, false); if (q.get('py')) pairRender({ y: +q.get('py'), m: +q.get('pm'), d: +q.get('pd'), n: q.get('pn') || '' }); }
})();
