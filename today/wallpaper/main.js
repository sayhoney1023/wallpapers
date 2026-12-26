'use strict';
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('today.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) {
    try { localStorage.setItem('today.' + k, JSON.stringify(v)); } catch (e) {}
    if (KEEP.includes(k)) { const t = store.get('times', {}); t[k] = Math.max(Date.now(), (t[k] || 0) + 1); try { localStorage.setItem('today.times', JSON.stringify(t)); } catch (e) {} vault(k, v, t[k]); }
  }
};
// localStorage는 디스크에 1분 넘게 늦게 쓰일 수 있어서, 그 사이 컴퓨터가 꺼지면 방금 바꾼 것이 사라짐.
// 잃으면 안 되는 것은 바로 쓰이는 IndexedDB에도 같이 넣고, 켤 때 더 새로운 쪽을 씀
const KEEP = ['items', 'done', 'week', 'focus'];
const vaultOpen = new Promise(ok => { try { const q = indexedDB.open('today', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch (e) { ok(null); } });
async function vault(k, v, t) { const db = await vaultOpen; if (db) try { db.transaction('kv', 'readwrite', { durability: 'strict' }).objectStore('kv').put({ v, t }, k); } catch (e) {} }
async function vaultCheck() {
  const db = await vaultOpen; if (!db) return;
  for (const k of KEEP) {
    const x = await new Promise(ok => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }), t = store.get('times', {});
    if (x && x.t > (t[k] || 0)) {
      t[k] = x.t; try { localStorage.setItem('today.' + k, JSON.stringify(x.v)); localStorage.setItem('today.times', JSON.stringify(t)); } catch (e) {}
      reread(k); if (k === 'items') plan();
    } else if (store.get(k, null) !== null && (!x || x.t < (t[k] || 0))) vault(k, store.get(k, null), t[k] || 0);
  }
}
const P = { helperkey: '', lang: 'ko', clock24: false, city: '서울', scene: 'auto', myphoto: '', effect: 'auto', layout: 'full', dim: 0, showweather: true, showcalendar: true, showtodo: true, showfocus: true, showmusic: true, todoreset: true, focusmin: 25, breakmin: 5, sound: true, todo: ['', '', '', '', '', ''], dday: [['', ''], ['', '']] };
const T = {
  ko: { week: '일월화수목금토', date: d => `${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`, am: '오전', pm: '오후', month: (y, m) => `${y}년 ${m + 1}월`, today: '오늘', todo: '오늘 할 일', todoOn: d => `${d.getMonth() + 1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`, empty: '"추가"를 눌러 적어 보세요', all: '모두 끝냈어요', add: '+ 추가', addTo: n => `${n}에 추가`, edit: '고치기', undo: '되돌리기', moreList: (a, b) => `더 보기 (${a}/${b})`, late: d => `${d.getMonth() + 1}/${d.getDate()}`, hold: '예: 오후 3시 치과', tip: '시간을 같이 쓰면 그 시각에 알려줘요', tipTime: '알림', words: { soon: '%분 뒤 시작해요', now: '지금 시작이에요', late: '%분 전에 시작했어요' }, tmr: '내일', wd: [...'일월화수목금토'], yearTip: '날짜를 누르면 그날로, 달 이름을 누르면 그 달로 가요', badKey: '연결 열쇠가 맞지 않아요', getting: '키보드를 켜는 중이에요', noHelper: '도우미가 꺼져 있어요', useKeys: '화면 자판 쓰기', others: n => `외 ${n}개`, past: '지남', gone: '지난 시간이라 알림 없음', goneTip: '지난 날에는 기록으로만 남아요', flip: t => `${t}로 바꾸기`, enterTip: 'Enter로 저장', away: '여기를 누르면 이어서 쓸 수 있어요', enter: '추가', save: '저장', space: '띄어쓰기', mins: n => n <= 0 ? '지금' : n < 60 ? `${n}분 뒤` : `${Math.floor(n / 60)}시간 ${n % 60 ? n % 60 + '분 ' : ''}뒤`, tomorrow: '내일', clockOf: (h, m) => `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${pad(m)}`, focus: '집중', rest: '휴식', go: '시작', pause: '멈춤', more: '계속', reset: '처음', times: n => n ? `오늘 ${n}번 집중` : '', feel: '체감', hum: '습도', dust: '미세먼지', fine: '초미세', grade: ['좋음', '보통', '나쁨', '매우 나쁨'], hour: h => h === 0 ? '자정' : h === 12 ? '정오' : (h < 12 ? '오전 ' : '오후 ') + (h % 12) + '시', h: h => h + '시', fail: m => `날씨를 불러오지 못했어요. ${m < 1 ? '30초' : m + '분'} 뒤에 다시 시도할게요`, nocity: c => `"${c}"을(를) 찾지 못했어요. 도시 이름을 확인해 주세요`, load: '날씨를 불러오는 중', rain: s => `${s}부터 비 소식이 있어요. 우산을 챙기세요`, rainnow: '지금 비가 와요', snow: s => `${s}부터 눈 소식이 있어요`, snownow: '지금 눈이 와요', dusty: '미세먼지가 많아요. 마스크를 챙기세요', cold: '많이 추워요. 따뜻하게 입으세요', hot: '많이 더워요. 물을 자주 드세요',
    wx: { 0: '맑음', 1: '대체로 맑음', 2: '구름 조금', 3: '흐림', fog: '안개', drizzle: '이슬비', rain: '비', heavy: '강한 비', ice: '어는 비', snow: '눈', shower: '소나기', storm: '천둥번개' } },
  en: { week: 'SMTWTFS', date: d => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), am: 'AM', pm: 'PM', month: (y, m) => new Date(y, m, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), today: 'Today', todo: 'Today', todoOn: d => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }), empty: 'Press "Add" to write something', all: 'All done', add: '+ Add', addTo: n => `Add to ${n}`, edit: 'Edit', undo: 'Undo', moreList: (a, b) => `More (${a}/${b})`, late: d => `${d.getMonth() + 1}/${d.getDate()}`, hold: 'e.g. 3pm dentist', tip: 'Add a time and you get a reminder', tipTime: 'Reminder', words: { soon: 'Starts in % min', now: 'Starting now', late: 'Started % min ago' }, tmr: 'Tmrw', wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], yearTip: 'Click a date or a month name to go there', badKey: 'The key does not match', getting: 'Getting the keyboard ready', noHelper: 'The helper is not running', useKeys: 'Use on-screen keys', others: n => `+${n} more`, past: 'Past', gone: 'Past, no reminder', goneTip: 'Past days are kept as a record', flip: t => `Make it ${t}`, enterTip: 'Enter to save', away: 'Click here to keep typing', enter: 'Add', save: 'Save', space: 'space', mins: n => n <= 0 ? 'Now' : n < 60 ? `In ${n} min` : `In ${Math.floor(n / 60)} h ${n % 60 ? n % 60 + ' min' : ''}`, tomorrow: 'Tomorrow', clockOf: (h, m) => `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`, focus: 'Focus', rest: 'Break', go: 'Start', pause: 'Pause', more: 'Resume', reset: 'Reset', times: n => n ? `${n} done today` : '', feel: 'Feels', hum: 'Humidity', dust: 'PM10', fine: 'PM2.5', grade: ['good', 'fair', 'poor', 'bad'], hour: h => (h % 12 || 12) + (h < 12 ? ' AM' : ' PM'), h: h => (h % 12 || 12) + (h < 12 ? 'a' : 'p'), fail: m => `Could not load the weather. Trying again in ${m < 1 ? '30 seconds' : m + ' minutes'}`, nocity: c => `Could not find "${c}". Check the city name`, load: 'Loading weather', rain: s => `Rain expected from ${s}. Take an umbrella`, rainnow: 'It is raining now', snow: s => `Snow expected from ${s}`, snownow: 'It is snowing now', dusty: 'Air quality is poor today', cold: 'It is very cold. Dress warmly', hot: 'It is very hot. Drink water',
    wx: { 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Cloudy', fog: 'Fog', drizzle: 'Drizzle', rain: 'Rain', heavy: 'Heavy rain', ice: 'Freezing rain', snow: 'Snow', shower: 'Showers', storm: 'Thunderstorm' } }
};
const L = () => T[P.lang] || T.ko;
const pad = n => String(n).padStart(2, '0');
const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const text = (el, s) => { if (el.textContent !== s) el.textContent = s; };

/* ---------- 시계, 날짜, D-day ---------- */
let wHint = ''; let items = store.get('items', []); if (!Array.isArray(items)) items = [];
let lastDay = '';
// 날짜, 안내, D-day 줄의 시작선을 맞춤 (시계는 원래 자리). 글자마다 왼쪽 여백이 달라서(특히 1) 상자만 맞추면 어긋나 보임
const edgeOf = {}, pen = document.createElement('canvas').getContext('2d');
function edge(ch, weight) {
  const k = weight + ch; if (k in edgeOf) return edgeOf[k];
  pen.font = `${weight} 200px Pretendard, "Malgun Gothic", sans-serif`; const v = -pen.measureText(ch).actualBoundingBoxLeft / 200; return edgeOf[k] = Math.abs(v) < .3 ? v : 0;
}
const setEdge = (e, size, lsb) => { const v = (.5 - lsb * size).toFixed(3) + 'rem'; if (e.style.marginLeft !== v) e.style.marginLeft = v; };
function alignLeft() {
  const first = e => [...e.textContent][0] || '';
  for (const [id, size, w] of [['date', 2.5, 500], ['hint', 1.5, 500], ['ddays', 1.45, 700]]) { const c = first($(id)); if (c) setEdge($(id), size, edge(c, w)); }
}
document.fonts.ready.then(() => { for (const k in edgeOf) delete edgeOf[k]; alignLeft(); });
function clock() {
  const d = new Date(), h = d.getHours();
  text($('ampm'), P.clock24 ? '' : h < 12 ? L().am : L().pm);
  text($('hm'), (P.clock24 ? pad(h) : h % 12 || 12) + ':' + pad(d.getMinutes()));
  text($('date'), L().date(d)); remind(d); alignLeft();
  const k = dayKey(d);
  if (k !== lastDay) { lastDay = k; view = null; yearOn = shownYear = 0; $('year').classList.add('hide'); sel = ''; page = 0; ddays(); calendar(); todos(); focusDraw(); }
}
function ddays() {
  const box = $('ddays'), now = new Date(), t0 = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  box.textContent = '';
  for (const [name, date] of P.dday) {
    const m = /(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(date || '');
    if (!m) continue;
    const n = Math.round((Date.UTC(+m[1], m[2] - 1, +m[3]) - t0) / 864e5), b = document.createElement('b'), s = document.createElement('span');
    b.textContent = n === 0 ? 'D-DAY' : n > 0 ? 'D-' + n : 'D+' + -n;
    s.append(b, name || ''); box.append(s);
  }
}

/* ---------- 움직임 ---------- */
// 켜지는 동안에는 움직이지 않다가, 화면이 다 차려진 뒤부터 부드럽게 바뀜
let lively = false; setTimeout(() => { lively = true; }, 1500);
const EASE = 'cubic-bezier(.22,.8,.3,1)';
const anim = (e, frames, ms, more) => lively && e.animate ? e.animate(frames, { duration: ms, easing: EASE, ...more }) : null;
const slideX = (e, dir) => anim(e, [{ opacity: 0, transform: `translateX(${dir * 2.2}rem)` }, { opacity: 1, transform: 'none' }], 280);
const rise = (e, wait = 0) => anim(e, [{ opacity: 0, transform: 'translateY(.7rem)' }, { opacity: 1, transform: 'none' }], 260, { delay: wait, fill: 'backwards' });
// 카드 높이가 바뀌면 툭 바뀌지 않고 이어지게 함 (아래 카드도 따라 움직임)
const smooth = e => {
  let h = 0, run = null;
  new ResizeObserver(() => {
    if (run) return; const now = e.offsetHeight, was = h; h = now;
    if (!was || !now || Math.abs(now - was) < 3 || !lively) return;
    e.style.overflow = 'hidden'; run = anim(e, [{ height: was + 'px' }, { height: now + 'px' }], 260);
    run.onfinish = run.oncancel = () => { run = null; e.style.overflow = ''; h = e.offsetHeight; };
  }).observe(e);
};
for (const id of ['weather', 'calendar', 'todo', 'year']) smooth($(id));

/* ---------- 달력 ---------- */
let shownMonth = 0;
let view = null, sel = '';   // 보고 있는 달, 고른 날짜(비어 있으면 오늘)
function calendar() {
  const now = new Date(), v = view || new Date(now.getFullYear(), now.getMonth(), 1), y = v.getFullYear(), m = v.getMonth(), g = $('cgrid');
  text($('cmonth'), L().month(y, m)); text($('ctoday'), L().today); g.textContent = '';
  const cell = (s, c) => { const e = document.createElement('span'); e.textContent = s; e.className = c; g.append(e); return e; };
  [...L().week].forEach(w => cell(w, 'w'));
  const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), total = Math.ceil((first + days) / 7) * 7, notes = [];
  for (let i = 0; i < total; i++) {
    const d = new Date(y, m, 1 - first + i), out = d.getMonth() !== m, hol = Holidays.get(d);
    const c = [out ? 'out' : '', d.getDay() === 0 || hol ? 'sun' : d.getDay() === 6 ? 'sat' : '', dayKey(d) === dayKey(now) ? 'now' : ''].join(' ');
    const e = cell(d.getDate(), c), k = dayKey(d), its = items.filter(x => x.day === k);
    e.classList.add('d'); if (k === (sel || dayKey(now)) && sel) e.classList.add('sel');
    if (its.length) { e.classList.add('dot'); if (its.every(x => x.done || isPast(x))) e.classList.add('alldone'); }
    e.onclick = () => { if (yearOn) { yearOn = 0; yearDraw(); } pickDay(k, out); };
    if (hol && !out) notes.push([d.getDate(), hol[P.lang] || hol.ko]);
  }
  const mm = y * 12 + m; if (shownMonth && mm !== shownMonth) { const dir = Math.sign(mm - shownMonth); slideX(g, dir); slideX($('cmonth'), dir * .4); rise($('cnote'), 60); } shownMonth = mm;
  const n = $('cnote'); n.textContent = '';
  // 이어지는 같은 연휴는 한 번에 적음
  const seen = []; for (const [d, s] of notes) { const base = s.replace(/ 연휴| holiday/g, ''), l = seen[seen.length - 1]; if (l && l.base === base && l.to === d - 1) l.to = d; else seen.push({ base, s: base, from: d, to: d }); }
  seen.forEach((x, i) => { const e = document.createElement('em'), s = document.createElement('span'); e.textContent = x.from === x.to ? x.from : x.from + '–' + x.to; s.textContent = x.s + (i < seen.length - 1 ? '   ' : ''); s.style.marginRight = '.9rem'; const w = document.createElement('span'); w.style.whiteSpace = 'nowrap'; w.append(e, s); n.append(w, ' '); });
}
// 날짜를 누름: 그날로 가고, 이미 고른 날이면 바로 적기 시작. 쓰던 글이 있으면 날짜만 바꿈
function pickDay(k, jump) {
  const d = toDate(k), inl = !$('inl').classList.contains('hide'), draft = !ed.id && (inl || !$('editor').classList.contains('hide'));
  if (k === selDay() && !draft && !jump) return openEditor(); if (!draft) closeEditor();
  sel = k === dayKey(new Date()) ? '' : k; page = 0; if (jump) view = new Date(d.getFullYear(), d.getMonth(), 1); calendar(); todos();
  if (draft) { ed.day = k; editorTitle(); if (inl) resume(); }
}

// 1년치 달력
let shownYear = 0, yearOn = 0;   // 보고 있는 해, 0이면 닫힘
function yearDraw() {
  $('cyear').classList.toggle('on', !!yearOn);
  const box = $('year'), was = shownYear; shownYear = yearOn;
  if (!yearOn) {
    if (!was) return; const a = anim(box, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(1.6rem) scale(.96)' }], 190, { fill: 'forwards' }), end = () => { if (!yearOn) box.classList.add('hide'); if (a) a.cancel(); };
    box.style.pointerEvents = 'none'; if (a) { a.onfinish = end; setTimeout(end, 400); } else end(); return;
  }
  box.classList.remove('hide'); box.style.pointerEvents = '';
  if (!was) { box.getAnimations && box.getAnimations().forEach(a => a.cancel()); anim(box, [{ opacity: 0, transform: 'translateX(1.6rem) scale(.96)' }, { opacity: 1, transform: 'none' }], 260); }
  const g = $('ygrid'), now = new Date(), today = dayKey(now), by = {}; g.textContent = ''; text($('yinfo'), L().yearTip);
  text($('ytitle'), P.lang === 'ko' ? yearOn + '년' : String(yearOn));
  for (const x of items) (by[x.day] = by[x.day] || []).push(x);
  for (let m = 0; m < 12; m++) {
    const cell = document.createElement('div'), b = document.createElement('button'), sec = document.createElement('section'), add = (s, c) => { const e = document.createElement('span'); e.textContent = s; e.className = c; sec.append(e); return e; };
    if (yearOn === now.getFullYear() && m === now.getMonth()) cell.className = 'this';
    const seen = view || now; if (yearOn === seen.getFullYear() && m === seen.getMonth()) cell.classList.add('view');
    b.textContent = P.lang === 'ko' ? m + 1 + '월' : new Date(yearOn, m, 1).toLocaleDateString('en-US', { month: 'long' });
    b.onclick = () => { view = new Date(yearOn, m, 1); yearOn = 0; yearDraw(); calendar(); };
    [...L().week].forEach(w => add(w, 'w')); for (let i = new Date(yearOn, m, 1).getDay(); i > 0; i--) add('', 'none');
    for (let n = new Date(yearOn, m + 1, 0).getDate(), i = 1; i <= n; i++) {
      const d = new Date(yearOn, m, i), k = dayKey(d), hol = Holidays.get(d), its = by[k] || [];
      const e = add(i, [d.getDay() === 0 || hol ? 'sun' : d.getDay() === 6 ? 'sat' : '', k === today ? 'now' : '', k === sel ? 'sel' : '', its.length ? 'dot' : '', its.length && its.every(x => x.done || isPast(x)) ? 'alldone' : ''].join(' '));
      e.onmouseenter = () => text($('yinfo'), [L().todoOn(d), hol && (hol[P.lang] || hol.ko), ...[...its].sort((p, q) => (p.time || '99').localeCompare(q.time || '99')).map(x => (x.time ? showTime(x.time) + ' ' : '') + x.text)].filter(Boolean).join('  ·  '));
      e.onclick = () => { yearOn = 0; yearDraw(); pickDay(k, true); };
    }
    cell.append(b, sec); g.append(cell); if (!was) rise(cell, 40 + (m % 4 + (m / 4 | 0)) * 28);
  }
  if (was && was !== yearOn) slideX(g, Math.sign(yearOn - was));
  g.onmouseleave = () => text($('yinfo'), L().yearTip);
}
$('cyear').onclick = $('cmonth').onclick = () => { yearOn = yearOn ? 0 : (view || new Date()).getFullYear(); yearDraw(); };
// 빈 바탕을 누르면 닫힘. 음악, 타이머 같은 카드를 누를 때는 그대로 둠
addEventListener('click', e => { if (yearOn && !(e.target.closest && e.target.closest('.card'))) { yearOn = 0; yearDraw(); } });
$('yclose').onclick = () => { yearOn = 0; yearDraw(); }; $('yprev').onclick = () => { yearOn--; yearDraw(); }; $('ynext').onclick = () => { yearOn++; yearDraw(); };

const move = n => { const v = view || new Date(new Date().getFullYear(), new Date().getMonth(), 1); view = new Date(v.getFullYear(), v.getMonth() + n, 1); calendar(); yearFollow(); };
// 작은 달력을 넘기면 펼쳐진 1년 달력도 같은 해로. 반대로 1년 달력만 넘길 때는 작은 달력을 그대로 둠 (둘러보다 닫아도 보던 달이 남게)
function yearFollow() { if (yearOn) { yearOn = (view || new Date()).getFullYear(); yearDraw(); } }
$('cprev').onclick = () => move(-1); $('cnext').onclick = () => move(1); $('ctoday').onclick = () => { view = null; sel = ''; page = 0; calendar(); todos(); yearFollow(); };

/* ---------- 할 일과 일정 ---------- */
// items: { id, day: '2026-12-25', time: '15:00' 또는 '', text, done }
let shownDay = '', shownRows = null, page = 0, undo = null, undoTimer = 0; const ROWS = 7;
const saveItems = () => { store.set('items', items); calendar(); todos(); yearDraw(); remind(new Date(), true); plan(); };
const toDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const showTime = t => { const [h, m] = t.split(':').map(Number); return P.clock24 ? t : L().clockOf(h, m); };
const selDay = () => sel || dayKey(new Date());
const minNow = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }, minOf = t => +t.slice(0, 2) * 60 + +t.slice(3);
const isPast = x => !!x.time && (x.day < dayKey(new Date()) || (x.day === dayKey(new Date()) && minOf(x.time) + 60 <= minNow()));   // 시작하고 1시간이 지나면 지난 일정
const dayName = k => k === dayKey(new Date()) ? L().todo : k === dayKey(new Date(Date.now() + 864e5)) && P.lang ? `${L().tomorrow}, ${L().todoOn(toDate(k))}` : L().todoOn(toDate(k));
function todos() {
  const today = dayKey(new Date()), day = selDay(), list = $('tlist'); let daily = store.get('done', { day: '', on: [] });
  if (P.todoreset && daily.day !== today) { daily = { day: today, on: [] }; store.set('done', daily); }
  const rows = items.filter(x => x.day === day || (day === today && x.day < today && !x.done && !x.time)).sort((p, q) => (p.done - q.done) || p.day.localeCompare(q.day) || (p.time || '99').localeCompare(q.time || '99') || p.id - q.id);
  if (day === today) for (const t of P.todo.map(x => (x || '').trim()).filter(Boolean)) rows.push({ daily: true, text: t, time: '', day, done: daily.on.includes(t) });
  const rank = x => x.done ? 2 : isPast(x) ? 1 : 0; rows.sort((p, q) => rank(p) - rank(q));
  const turned = shownDay && shownDay !== day + page, dir = turned ? (day + page > shownDay ? 1 : -1) : 0, fresh = shownRows; shownDay = day + page; shownRows = new Set(rows.map(x => x.id || x.text));
  list.textContent = ''; text($('ttitle'), dayName(day)); text($('tadd'), L().add);
  const live = rows.filter(x => x.done || !isPast(x)), n = live.filter(x => x.done).length, pages = Math.max(1, Math.ceil(rows.length / ROWS)); page %= pages;
  text($('tcount'), !live.length ? '' : n === live.length ? L().all : `${n} / ${live.length}`);
  if (!rows.length) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = L().empty; li.onclick = () => openEditor(); list.append(li); }
  for (const x of rows.slice(page * ROWS, page * ROWS + ROWS)) {
    const li = document.createElement('li'), add = (tag, c, s) => { const e = document.createElement(tag); if (c) e.className = c; if (s) e.textContent = s; li.append(e); return e; };
    li.className = x.done ? 'done' : isPast(x) ? 'past' : '';
    const tick = add('i'); if (x.day < today && day === today) add('span', 'late', L().late(toDate(x.day))); if (x.time) add('span', 'when', showTime(x.time)); add('span', 'txt', x.text); if (!x.done && isPast(x)) add('span', 'ago', L().past);
    if (!x.daily) { const e = add('button', '', '✎'), d = add('button', '', '✕'); e.onclick = v => { v.stopPropagation(); openEditor(x); }; d.onclick = v => { v.stopPropagation(); undo = x; items = items.filter(y => y.id !== x.id); saveItems(); clearTimeout(undoTimer); undoTimer = setTimeout(() => { undo = null; todos(); }, 8000); }; }
    li.onclick = () => { if (!x.daily) openEditor(x); };
    tick.onclick = v => { v.stopPropagation(); if (x.daily) { const d = store.get('done', { day: '', on: [] }); d.on = d.on.includes(x.text) ? d.on.filter(y => y !== x.text) : [...d.on, x.text]; d.day = today; store.set('done', d); todos(); } else { x.done = !x.done; saveItems(); } };
    list.append(li); if (!turned && fresh && !fresh.has(x.id || x.text)) rise(li);
  }
  if (turned) { slideX(list, dir * .7); slideX($('ttitle'), dir * .4); }
  // 오늘 카드 아래에 내일 일정 한 줄. 누르면 내일로 감
  const next = tomorrow(), soonest = day !== today ? [] : items.filter(x => x.day === next && !x.done).sort((p, q) => (p.time || '99').localeCompare(q.time || '99') || p.id - q.id), [b, e, s, i] = $('tnext').children;
  $('tnext').classList.toggle('hide', !soonest.length);
  if (soonest.length) { text(b, L().tomorrow); text(e, soonest[0].time ? showTime(soonest[0].time) : ''); text(s, soonest[0].text); text(i, soonest.length > 1 ? L().others(soonest.length - 1) : ''); }
  text($('tmore'), pages > 1 ? L().moreList(page + 1, pages) : ''); text($('tundo'), undo ? L().undo : '');
}
const tomorrow = () => { const d = new Date(); return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)); };
$('tnext').onclick = () => { closeEditor(); sel = tomorrow(); page = 0; const d = toDate(sel); view = new Date(d.getFullYear(), d.getMonth(), 1); calendar(); todos(); };

// 다른 날짜나 달을 보다가 3분 동안 안 건드리면 오늘로 돌아옴 (글을 쓰는 중이면 기다림)
let touched = Date.now(); addEventListener('mousedown', () => { touched = Date.now(); }, true);
setInterval(() => {
  if (!sel && !view && !page && !yearOn) return; if (!$('inl').classList.contains('hide') || !$('editor').classList.contains('hide')) { touched = Date.now(); return; }
  if (Date.now() - touched >= 180000) { view = null; sel = ''; page = 0; yearOn = 0; yearDraw(); calendar(); todos(); }
}, 5000);
$('tmore').onclick = () => { page++; todos(); };
$('tundo').onclick = () => { if (undo) items.push(undo); undo = null; saveItems(); };
$('tadd').onclick = () => !$('inl').classList.contains('hide') && !ed.id ? resume() : openEditor();   // 쓰던 글이 있으면 이어서
function reread(k) {
  if (k === 'items') { items = store.get('items', []); calendar(); todos(); yearDraw(); }
  if (k === 'done') todos();
  if (k === 'week') { week = !!store.get('week', false); weatherDraw(); }
}
addEventListener('storage', e => { if (e.key && e.key.startsWith('today.')) reread(e.key.slice(6)); });
setTimeout(vaultCheck);

// 앞으로 일주일 일정을 도우미에게 맡김: 배경화면이 멈춰 있어도(게임, 화면 꺼짐) 윈도우 알림이 뜸. 도우미가 없으면 배경화면이 직접 소리를 냄
let planned = 0;
async function plan() {
  if (P.layout === 'clock' || !P.showtodo) return;
  const h = await helperKey(); if (!h) return; const d = new Date(), today = dayKey(d), last = dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7));
  const list = store.get('items', []).filter(x => x.time && !x.done && x.day >= today && x.day <= last).map(x => ({ id: x.id, day: x.day, time: x.time, text: x.text, when: showTime(x.time) }));
  try { const c = new AbortController(); setTimeout(() => c.abort(), 3000); const r = await fetch(`http://127.0.0.1:${h.port}/plan`, { method: 'POST', headers: { 'X-Today': h.token }, body: JSON.stringify({ items: list, sound: !!P.sound, words: L().words }), signal: c.signal }); planned = r.ok ? Date.now() : 0; } catch (e) { planned = 0; }
}
setTimeout(plan, 4000);

// 다가오는 일정 한 줄, 그 시각에 알림
let soon = '', lastRemind = '';
function remind(d, force) {
  const now = pad(d.getHours()) + ':' + pad(d.getMinutes()), today = dayKey(d);
  if (now === lastRemind && !force) return;
  const fresh = now !== lastRemind && lastRemind !== ''; lastRemind = now;
  if (fresh && !holding) { calendar(); todos(); } if (fresh) plan();
  const mine = items.filter(x => x.day === today && x.time && !x.done).sort((p, q) => p.time.localeCompare(q.time)), min = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; }, at = min(now);
  if (fresh && mine.some(x => x.time === now)) { if (Date.now() - planned > 13e4) chime(); $('flash').style.opacity = .35; setTimeout(() => $('flash').style.opacity = 0, 350); }
  const x = mine.find(y => min(y.time) >= at - 5 && min(y.time) <= at + 180);
  soon = x ? `${L().mins(min(x.time) - at)}  ${x.text}` : ''; hintDraw();
}

/* ---------- 글 입력 (자판 또는 도우미 입력창) ---------- */
const KEY = { ko: ['ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', 'ㅋㅌㅊㅍㅠㅜㅡ'], KO: ['ㅃㅉㄸㄲㅆㅛㅕㅑㅒㅖ', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', 'ㅋㅌㅊㅍㅠㅜㅡ'], en: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], EN: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'] };
const ed = { id: 0, day: '', keys: [], han: true, shift: false };
const input = $('einput');
const editorTitle = () => text($('etitle'), ed.id ? L().edit : L().addTo(ed.day === dayKey(new Date()) ? L().today : L().todoOn(toDate(ed.day))));
function openEditor(x) {
  ed.id = x ? x.id : 0; ed.day = x ? x.day : selDay(); const first = x ? (x.time ? showTime(x.time) + ' ' : '') + x.text : '';
  ed.keys = [...first]; ed.han = P.lang === 'ko'; ed.shift = false;
  editorTitle(); input.placeholder = L().hold; $('eclose').textContent = '✕';
  ed.live = false; ed.tail = ''; ed.flip = false; ed.base = ''; closeEditor(); connect();
}
function closeEditor() { turn++; $('editor').classList.add('hide'); $('inl').classList.add('hide'); $('inl').classList.remove('wait'); if (link) { const l = link; link = null; l.post('close'); } }
function skipWait() { turn++; $('inl').classList.add('hide'); $('inl').classList.remove('wait'); clickKeys(); }
function clickKeys() { $('editor').classList.remove('hide'); keysDraw(); typed(); try { input.focus({ preventScroll: true }); } catch (e) {} }
function typed() {
  const front = Hangul.compose(ed.keys); input.value = front + ed.tail; try { input.setSelectionRange(front.length, front.length); } catch (e) {}
  tip();
}
function readNow(s) {
  const d = new Date(), r = Hangul.readTime(s, ed.day === dayKey(d) ? d.getHours() * 60 + d.getMinutes() : -1);
  if (r.time !== ed.base) { ed.base = r.time; ed.flip = false; }
  r.other = r.time && pad((+r.time.slice(0, 2) + 12) % 24) + r.time.slice(2); if (ed.flip) [r.time, r.other] = [r.other, r.time];
  return r;
}
function tip() {
  const r = readNow(input.value);
  const t = $('itext'), v = input.value; const n = v.length - ed.tail.length, bar = document.createElement('u');
  t.textContent = ''; t.append(v.slice(0, n), bar, v ? v.slice(n) : L().hold); t.classList.toggle('none', !v); t.scrollLeft = v ? Math.max(0, bar.offsetLeft - t.clientWidth + 12) : 0; text($('ihan'), ed.han ? '한' : 'A'); text($('isave'), L().save); $('isave').classList.toggle('hide', !v.trim());
  for (const h of [$('ehint'), $('ihint')]) tipDraw(h, r);
}
function tipDraw(h, r) {
  h.textContent = ''; if (h.id === 'ihint') {
    if ($('inl').classList.contains('wait')) { const f = document.createElement('button'); f.textContent = L().useKeys; f.onclick = skipWait; h.append(badKey ? L().badKey : L().getting, f); return; }
    if ($('inl').classList.contains('away') && !r.time) { h.textContent = L().away; return; } if (!r.time && input.value) { h.textContent = L().enterTip; return; } }
  if (r.time) { const b = document.createElement('b'); const now = dayKey(new Date()), gone = ed.day < now || (ed.day === now && minOf(r.time) <= minNow()); b.textContent = gone ? showTime(r.time) : `${L().tipTime} ${showTime(r.time)}`; const f = document.createElement('button'); f.textContent = L().flip(showTime(r.other)); f.onmousedown = e => {   // 누르는 순간 바로 바꿈 (떼기 전에 입력이 끊겨도 놓치지 않게)
    e.preventDefault(); ed.flip = !ed.flip; tip();
    const x = ed.id && items.find(y => y.id === ed.id); if (x) { x.time = readNow(input.value).time; saveItems(); }
  }; h.append(b, f, '  ' + (gone ? L().gone : r.text)); } else h.textContent = ed.day < dayKey(new Date()) ? L().goneTip : L().tip;
}
function submit(s) {
  const r = readNow(s.slice(0, 60)); if (!r.text) return;
  const x = ed.id && items.find(y => y.id === ed.id);
  if (x) { x.text = r.text; x.time = r.time; } else items.push({ id: Date.now(), day: ed.day, time: r.time, text: r.text, done: false });
  if (!x) page = 0; saveItems(); closeEditor();
}
function press(k) {
  if (k === 'back') {   // 쓰는 중인 글자는 자모씩, 다 쓴 글자는 한 글자씩 지움
    const n = Hangul.compose(ed.keys).length;
    if (ed.live) { ed.keys.pop(); if (Hangul.compose(ed.keys).length < n) ed.live = false; } else { ed.keys = [...Hangul.compose(ed.keys)]; ed.keys.pop(); }
  } else if (input.value.length < 60) { if (!ed.live) ed.keys = [...Hangul.compose(ed.keys)]; ed.keys.push(k); ed.live = true; }
  if (ed.shift) { ed.shift = false; keysDraw(); } typed();
}
function keysDraw() {
  const box = $('keys'); box.textContent = ''; const name = ed.han ? (ed.shift ? 'KO' : 'ko') : ed.shift ? 'EN' : 'en';
  const row = () => { const r = document.createElement('div'); box.append(r); return (s, f, c) => { const b = document.createElement('button'); b.textContent = s; if (c) b.className = c; b.onmousedown = e => e.preventDefault(); b.onclick = f; r.append(b); }; };
  let k = row(); [...'1234567890'].forEach(c => k(c, () => press(c)));
  k = row(); [...KEY[name][0]].forEach(c => k(c, () => press(c)));
  k = row(); [...KEY[name][1]].forEach(c => k(c, () => press(c)));
  k = row(); k('⇧', () => { ed.shift = !ed.shift; keysDraw(); }, 'k15' + (ed.shift ? ' lit' : '')); [...KEY[name][2]].forEach(c => k(c, () => press(c))); k('⌫', () => press('back'), 'k15');
  k = row(); k(ed.han ? '영어' : '한글', () => { ed.han = !ed.han; ed.shift = false; keysDraw(); }, 'k15'); k(':', () => press(':')); k(',', () => press(',')); k(L().space, () => press(' '), 'k5'); k('.', () => press('.')); k('?', () => press('?')); k(ed.id ? L().save : L().enter, () => submit(input.value), 'enter');
}
// 진짜 키보드가 들어오는 환경이면 그대로 쓸 수 있음
input.oninput = () => { ed.keys = [...input.value]; ed.tail = ''; tip(); };
input.onkeydown = e => { if (e.isComposing) return; if (e.key === 'Enter') submit(input.value); if (e.key === 'Escape') closeEditor(); };
$('eclose').onclick = closeEditor;

// 도우미(helper/input_helper.pyw)가 켜져 있으면 진짜 키보드로 카드 안에 바로 씀. 꺼져 있으면 화면 자판
let link = null, turn = 0, badKey = false;
const HELPER_PORT = 47614;
function helperKey() {
  if (/^[0-9a-f]{32}$/.test(P.helperkey)) return Promise.resolve({ port: HELPER_PORT, token: P.helperkey });   // 설정에 붙여 넣은 연결 열쇠
  return new Promise(ok => { const s = document.createElement('script'); s.src = 'helper/token.js?' + Date.now(); s.onload = () => { s.remove(); ok(window.TODAY_HELPER || null); }; s.onerror = () => { s.remove(); ok(null); }; document.head.append(s); });
}
// 도우미를 연결한 적이 없으면 음악 버튼을 숨김 (눌러도 안 되는 버튼은 안 보이는 게 나음)
async function helperSeen() { document.body.classList.toggle('nohelper', !await helperKey()); }
helperSeen();
async function connect() {
  link = null; const me = ++turn, id = Date.now() + '-' + Math.random(), began = Date.now(), inl = $('inl'); let h = await helperKey();
  const post = (path, ms) => { const c = new AbortController(); if (ms) setTimeout(() => c.abort(), ms); return fetch(`http://127.0.0.1:${h.port}/${path}`, { method: 'POST', headers: { 'X-Today': h.token }, body: id, signal: c.signal })
    .then(r => { if (badKey !== (r.status === 403)) { badKey = !badKey; if (path === 'open') tip(); } return r.ok ? r.json() : null; }).catch(() => null); };
  let up = h && await post('open', 900); if (me !== turn) return;
  if (!up) {
    // 컴퓨터를 막 켜서 도우미가 아직 안 떴을 수 있음. 써 본 적이 있으면 입력칸을 먼저 열고 기다리다가, 늦어지면 화면 자판을 보여 줌
    if (h && inl.classList.contains('hide') && $('editor').classList.contains('hide')) { inl.classList.remove('hide', 'away'); inl.classList.add('wait'); typed(); }
    else if (!inl.classList.contains('wait')) { inl.classList.add('hide'); clickKeys(); }
    while (!up) {
      await new Promise(ok => setTimeout(ok, 400)); if (me !== turn) return;
      if (inl.classList.contains('wait') && Date.now() - began > 20000) { inl.classList.add('hide'); inl.classList.remove('wait'); clickKeys(); }
      if (Date.now() - began > 60000) return;
      h = await helperKey(); up = h && await post('open', 900); if (me !== turn) return;
    }
    $('editor').classList.add('hide');
  }
  const l = link = { post }; inl.classList.remove('hide', 'away', 'wait'); typed();
  while (link === l) {
    const r = await post('keys'); if (link !== l) return;
    if (!r) { link = null; inl.classList.add('hide'); return connect(); }
    for (const k of r.keys) { typeKey(k); if (link !== l) return; }
    if (r.end) {   // 다른 곳을 누름. 입력칸을 누른 것이면 그대로 두고 이어서 씀
      link = null; if (holding) { lost = true; return; }   // 입력칸을 누르고 있는 중이면 떼는 순간 다시 이어지므로 회색으로 바꾸지 않음
      $('inl').classList.add('away'); tip(); return fade(500);
    }
  }
}
const SHIFTED = Object.fromEntries([0, 1, 2].flatMap(i => [...KEY.en[i]].map((c, j) => [c, [KEY.ko[i][j], KEY.KO[i][j]]])));
function typeKey(k) {
  if (k.s === 'enter') return input.value.trim() ? submit(input.value) : closeEditor();
  if (k.s === 'esc') return closeEditor();
  if (k.s === 'han') { ed.han = !ed.han; return tip(); }
  if (k.s === 'back') return press('back');
  if (k.s) {   // 화살표, Home, End, Delete
    const v = input.value; let n = v.length - ed.tail.length;
    if (k.s === 'left') n = Math.max(0, n - 1); if (k.s === 'right') n = Math.min(v.length, n + 1); if (k.s === 'home') n = 0; if (k.s === 'end') n = v.length;
    ed.keys = [...v.slice(0, n)]; ed.tail = v.slice(k.s === 'del' ? n + 1 : n); ed.live = false; return typed();
  }
  if (k.l && ed.han) return press(SHIFTED[k.l][k.u ? 1 : 0]);
  for (const c of k.c || '') if (c >= ' ') press(c);
}
let holding = false, fadeTimer = 0, lost = false;
const fade = ms => { clearTimeout(fadeTimer); fadeTimer = setTimeout(() => { if (!holding && $('inl').classList.contains('away') && !input.value.trim()) closeEditor(); }, ms); };
$('inl').addEventListener('mousedown', () => { holding = true; }); addEventListener('mouseup', () => { holding = false; if (lost) { lost = false; $('inl').classList.add('away'); tip(); } fade(500); });
const resume = () => { lost = false; $('inl').classList.remove('away'); connect(); };
$('inl').onmouseup = e => { if (!e.target.closest('#iclose,#isave') && !$('inl').classList.contains('wait')) resume(); };
// 글자를 누르면 그 자리로 커서를 옮김 (누른 곳에서 가장 가까운 글자 사이)
function caretTo(n) { const v = input.value; ed.keys = [...v.slice(0, n)]; ed.tail = v.slice(n); ed.live = false; typed(); }
$('itext').onmousedown = e => {
  const v = input.value; if (e.button || !v) return; let i = 0, n = v.length;
  find: for (const t of $('itext').childNodes) if (t.nodeType === 3) for (let j = 0; j < t.length; j++, i++) {
    const r = document.createRange(); r.setStart(t, j); r.setEnd(t, j + 1); const b = r.getBoundingClientRect();
    if (e.clientX < b.left + b.width / 2) { n = i; break find; }
  }
  caretTo(n);
};
input.onclick = () => { if (input.selectionStart === input.selectionEnd) caretTo(input.selectionStart); };
$('isave').onclick = () => submit(input.value);
$('ihan').onclick = e => { ed.han = !ed.han; tip(); };
$('iclose').onclick = e => { e.stopPropagation(); closeEditor(); };

/* ---------- 집중 타이머 ---------- */
const F = { rest: false, run: false, end: 0, left: 0, started: false };
const fLen = () => (F.rest ? P.breakmin : P.focusmin) * 60;
function focusReset(rest) { F.rest = rest; F.run = false; F.started = false; F.left = fLen(); focusDraw(); }
function focusDraw() {
  const s = Math.max(0, Math.ceil(F.run ? (F.end - Date.now()) / 1000 : F.left)), c = store.get('focus', { day: '', n: 0 });
  text($('ftime'), Math.floor(s / 60) + ':' + pad(s % 60)); text($('fmode'), F.rest ? L().rest : L().focus);
  text($('fgo'), F.run ? L().pause : F.started ? L().more : L().go); text($('freset'), L().reset);
  text($('fdots'), L().times(c.day === dayKey(new Date()) ? c.n : 0));
  $('arc').style.strokeDashoffset = 1 - s / fLen();
}
function focusTick() {
  if (!F.run) return;
  if (Date.now() >= F.end) {
    if (!F.rest) { const c = store.get('focus', { day: '', n: 0 }), k = dayKey(new Date()); store.set('focus', { day: k, n: c.day === k ? c.n + 1 : 1 }); }
    chime(); $('flash').style.opacity = .35; setTimeout(() => $('flash').style.opacity = 0, 350);
    focusReset(!F.rest);
  }
  focusDraw();
}
let AC = null;
function chime() {
  if (!P.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.resume) AC.resume();
    [[659, 0], [784, .22], [1047, .44]].forEach(([f, t]) => { const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + t; o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.16, n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + 1.3); o.connect(g).connect(AC.destination); o.start(n); o.stop(n + 1.4); });
  } catch (e) {}
}
$('fgo').onclick = () => { if (F.run) { F.left = (F.end - Date.now()) / 1000; F.run = false; } else { F.end = Date.now() + F.left * 1000; F.run = F.started = true; try { AC = AC || new AudioContext(); AC.resume(); } catch (e) {} } focusDraw(); };
$('freset').onclick = () => focusReset(false);

/* ---------- 날씨 (Open-Meteo, 열쇠 없이 쓸 수 있음) ---------- */
const CITY = { 서울: [37.5665, 126.978], 부산: [35.1796, 129.0756], 대구: [35.8714, 128.6014], 인천: [37.4563, 126.7052], 광주: [35.1595, 126.8526], 대전: [36.3504, 127.3845], 울산: [35.5384, 129.3114], 세종: [36.48, 127.289], 수원: [37.2636, 127.0286], 성남: [37.42, 127.1265], 고양: [37.6584, 126.832], 용인: [37.2411, 127.1776], 의정부: [37.7381, 127.0337], 춘천: [37.8813, 127.7298], 강릉: [37.7519, 128.8761], 청주: [36.6424, 127.489], 천안: [36.8151, 127.1139], 전주: [35.8242, 127.148], 목포: [34.8118, 126.3922], 여수: [34.7604, 127.6622], 포항: [36.019, 129.3435], 창원: [35.228, 128.6811], 진주: [35.18, 128.1076], 제주: [33.4996, 126.5312] };
const CITY_EN = { 서울: 'Seoul', 부산: 'Busan', 대구: 'Daegu', 인천: 'Incheon', 광주: 'Gwangju', 대전: 'Daejeon', 울산: 'Ulsan', 세종: 'Sejong', 수원: 'Suwon', 성남: 'Seongnam', 고양: 'Goyang', 용인: 'Yongin', 의정부: 'Uijeongbu', 춘천: 'Chuncheon', 강릉: 'Gangneung', 청주: 'Cheongju', 천안: 'Cheonan', 전주: 'Jeonju', 목포: 'Mokpo', 여수: 'Yeosu', 포항: 'Pohang', 창원: 'Changwon', 진주: 'Jinju', 제주: 'Jeju' };
const cityName = n => P.lang === 'en' && CITY_EN[n] || n;   // 표에 있는 도시는 화면 언어에 맞춰 보여줌
const hour24 = h => P.lang === 'en' && P.clock24 ? pad(h) + ':00' : '';
let W = store.get('weather', null), wErr = '', wTurn = 0;
const kind = c => c <= 3 ? c : c <= 48 ? 'fog' : c === 56 || c === 57 || c === 66 || c === 67 ? 'ice' : c <= 55 ? 'drizzle' : c === 65 ? 'heavy' : c <= 63 ? 'rain' : c <= 77 || c === 85 || c === 86 ? 'snow' : c <= 82 ? 'shower' : 'storm';
const wet = c => { const k = kind(c); return ['drizzle', 'ice', 'rain', 'heavy', 'shower', 'storm'].includes(k) ? 'rain' : k === 'snow' ? 'snow' : ''; };
const json = async u => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } };
async function locate(name) {
  const s = name.trim(), bare = s.replace(/(특별자치시|특별자치도|특별시|광역시|시)$/, ''), short = Object.keys(CITY_EN).find(k => CITY_EN[k].toLowerCase() === s.toLowerCase()) || bare;
  if (CITY[short]) return { name: short, at: CITY[short] };
  const r = await json(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=${P.lang}&format=json&name=${encodeURIComponent(s)}`), g = r.results && r.results[0];
  if (!g) { const e = new Error('city'); e.city = true; throw e; }
  return { name: g.name, at: [g.latitude, g.longitude] };
}
// 못 불러오면 5초 간격으로 3번, 그다음 30초마다, 10번 넘게 안 되면 5분마다. 인터넷이 돌아오면 바로
// 화면이 꺼지면 타이머가 멈추므로 "몇 분 뒤"가 아니라 "몇 시에"로 정해 두고 매초 확인함 (켜지는 순간 바로 새로 받음)
let wFails = 0, wDue = 0, wBusy = 0, wShown = false;
function weatherWatch() { const t = Date.now(); if (P.showweather && (wBusy ? t - wBusy > 15000 : t >= wDue)) weather(); }
addEventListener('online', () => { if (wFails) weather(); });
async function weather() {
  const turn = ++wTurn; let wait = 20; wBusy = Date.now();
  if (P.showweather) try {
    const c = await locate(P.city || '서울'), q = `latitude=${c.at[0]}&longitude=${c.at[1]}&timezone=auto`;
    const [f, a] = await Promise.all([json(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&forecast_days=7&timeformat=unixtime`), json(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=pm10,pm2_5`).catch(() => null)]);
    if (turn !== wTurn) return;
    W = { t: Date.now(), city: c.name, off: f.utc_offset_seconds, now: f.current, hour: f.hourly, day: f.daily, air: a && a.current }; wErr = ''; store.set('weather', W); wFails = 0;
  } catch (e) { if (turn !== wTurn) return; if (e.city) { wErr = L().nocity(P.city); W = null; wFails = 0; } else { wait = ++wFails < 4 ? 1 / 12 : wFails <= 10 ? .5 : 5; wErr = wFails < 4 ? '' : L().fail(wait); } }
  wBusy = 0; wDue = Date.now() + wait * 6e4; weatherDraw(); scene();
}
const SVG = {
  sun: '<circle cx="24" cy="24" r="9" fill="#ffd27a"/><g stroke="#ffd27a" stroke-width="3" stroke-linecap="round"><path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.6 10.6l3.5 3.5M33.9 33.9l3.5 3.5M10.6 37.4l3.5-3.5M33.9 14.1l3.5-3.5"/></g>',
  moon: '<path d="M33 29.5A14 14 0 0 1 18.5 11 14.5 14.5 0 1 0 37 28.6a14 14 0 0 1-4 .9z" fill="#ffe3a8"/>',
  cloud: c => `<path d="M14 36a8.5 8.5 0 0 1-.6-17A11.5 11.5 0 0 1 35.4 17 9.6 9.6 0 0 1 35 36z" fill="${c}"/>`,
  drop: '<g stroke="#8fc1ff" stroke-width="3" stroke-linecap="round"><path d="M17 39l-2 5M25 39l-2 5M33 39l-2 5"/></g>',
  flake: '<g fill="#fff"><circle cx="16" cy="42" r="2"/><circle cx="25" cy="44" r="2"/><circle cx="34" cy="42" r="2"/></g>',
  bolt: '<path d="M26 30l-7 9h5l-2 7 8-10h-5l3-6z" fill="#ffd27a"/>',
  fog: '<g stroke="#dfe6ee" stroke-width="3" stroke-linecap="round"><path d="M10 40h28M15 45h18"/></g>'
};
function icon(code, day) {
  const k = kind(code), base = day ? SVG.sun : SVG.moon, up = s => `<g transform="translate(0 -5)">${s}</g>`; let s;
  if (k === 0) s = base;
  else if (k === 1 || k === 2) s = `<g transform="translate(9 -5) scale(.72)">${base}</g>` + `<g transform="translate(-2 5) scale(.92)">${SVG.cloud('#f2f5f8')}</g>`;
  else if (k === 3) s = SVG.cloud('#dfe6ee');
  else if (k === 'fog') s = up(SVG.cloud('#dfe6ee')) + SVG.fog;
  else if (k === 'snow') s = up(SVG.cloud('#eef2f6')) + SVG.flake;
  else if (k === 'storm') s = up(SVG.cloud('#c3ccd6')) + SVG.bolt;
  else s = up(SVG.cloud('#dfe6ee')) + SVG.drop;
  return `<svg viewBox="0 0 48 48">${s}</svg>`;
}
// 아래 줄이 넘치면 간격과 글자를 조금씩 줄여서 한 줄에 맞춤
let week = !!store.get('week', false);   // 요일별로 볼지. 고른 것을 기억해서 껐다 켜도 그대로
$('weather').onclick = () => {
  if (!W || !W.day.weather_code) return; week = !week; store.set('week', week); weatherDraw();
  // 구분선은 가만히 두고 여섯 칸만 차례로 움직임
  const cells = [...$('hours').children], dir = week ? 1 : -1; (week ? cells : cells.reverse()).forEach((e, i) => anim(e, [{ opacity: 0, transform: `translateX(${dir * .9}rem)` }, { opacity: 1, transform: 'none' }], 240, { delay: i * 18, fill: 'backwards' }));
};
function footFit() {
  const f = $('wfoot'); f.style.fontSize = f.style.columnGap = ''; f.style.flexWrap = 'nowrap';
  for (let k = 0; k <= 8 && f.scrollWidth > f.clientWidth; k++) { f.style.columnGap = Math.max(.7, 1.2 - k * .15) + 'rem'; f.style.fontSize = 1.08 - k * .02 + 'rem'; }
  if (f.scrollWidth > f.clientWidth) f.style.flexWrap = '';
}
document.fonts.ready.then(() => footFit());
const grade = (v, a) => v <= a[0] ? 0 : v <= a[1] ? 1 : v <= a[2] ? 2 : 3, GC = ['good', 'ok', 'bad', 'worst'];
function weatherDraw() {
  const old = !W || Date.now() - W.t > 3 * 36e5;
  if (old && W && wShown && wFails < 4 && !wErr) return;   // 막 켜져서 새로 받는 몇 초 동안은 보이던 것을 그대로 둠
  $('hours').textContent = ''; $('wfoot').textContent = ''; wShown = !old;
  if (old) { text($('wtemp'), '–'); text($('wtext'), wErr || L().load); text($('wcity'), ''); text($('wrange'), ''); $('wicon').innerHTML = icon(3, true); $('hours').classList.add('hide'); wHint = ''; hintDraw(); return; }
  $('hours').classList.remove('hide');
  const n = W.now, now = Date.now() / 1000, h = W.hour; let i = h.time.findIndex(t => t + 3600 > now); if (i < 0) i = 0;
  text($('wtemp'), Math.round(n.temperature_2m) + '°'); text($('wtext'), L().wx[kind(n.weather_code)]); text($('wcity'), cityName(W.city));
  $('wicon').innerHTML = icon(n.weather_code, n.is_day);
  text($('wrange'), `${Math.round(W.day.temperature_2m_min[0])}° / ${Math.round(W.day.temperature_2m_max[0])}°`);
  const local = t => new Date((t + W.off) * 1000).getUTCHours();
  const D = W.day; $('hours').classList.toggle('week', week && !!D.weather_code);
  if (week && D.weather_code && D.time.length > 2) for (let k = 1; k <= 6 && k < D.time.length; k++) {   // 요일별: 내일부터 6일
    const d = new Date((D.time[k] + W.off) * 1000).getUTCDay(), e = document.createElement('div'); e.className = 'hour' + (d === 0 ? ' sun' : d === 6 ? ' sat' : '');
    e.innerHTML = `<span>${k === 1 ? L().tmr : L().wd[d]}</span><div>${icon(D.weather_code[k], true)}</div><span>${Math.round(D.temperature_2m_max[k])}°</span><i>${Math.round(D.temperature_2m_min[k])}°</i>`; $('hours').append(e);
  } else for (let k = 1; k <= 6; k++) {
    const j = i + k; if (j >= h.time.length) break;
    const e = document.createElement('div'); e.className = 'hour'; const p = h.precipitation_probability[j];
    e.innerHTML = `<span>${hour24(local(h.time[j])) || L().h(local(h.time[j]))}</span><div>${icon(h.weather_code[j], h.is_day[j])}</div><span>${Math.round(h.temperature_2m[j])}°</span><i>${p >= 20 ? p + '%' : ''}</i>`; $('hours').append(e);
  }
  const foot = (a, b, c) => { const s = document.createElement('span'), x = document.createElement('b'); x.textContent = b; if (c) x.className = c; s.append(a + ' ', x); $('wfoot').append(s); };
  foot(L().feel, Math.round(n.apparent_temperature) + '°'); foot(L().hum, n.relative_humidity_2m + '%');
  let dusty = false;
  if (W.air && W.air.pm10 != null) { const a = grade(W.air.pm10, [30, 80, 150]), b = grade(W.air.pm2_5, [15, 35, 75]); foot(L().dust, L().grade[a], GC[a]); foot(L().fine, L().grade[b], GC[b]); dusty = a > 1 || b > 1; }
  footFit();
  // 오늘 가장 쓸모 있는 한 줄
  let msg = ''; const w = wet(n.weather_code);
  if (w) msg = w === 'rain' ? L().rainnow : L().snownow;
  else { for (let j = i + 1; j < Math.min(i + 13, h.time.length); j++) { const x = wet(h.weather_code[j]); if (x && h.precipitation_probability[j] >= 50) { msg = L()[x](hour24(local(h.time[j])) || L().hour(local(h.time[j]))); break; } } }
  if (!msg && dusty) msg = L().dusty;
  if (!msg && n.apparent_temperature <= -8) msg = L().cold;
  if (!msg && n.apparent_temperature >= 33) msg = L().hot;
  wHint = wErr ? wErr : msg; hintDraw();
}
function hintDraw() { text($('hint'), soon || (P.showweather ? wHint : '')); alignLeft(); }

/* ---------- 배경 사진과 비, 눈 ---------- */
let shown = '', face = 0;
function part() {
  if (P.scene !== 'auto') return P.scene;
  const d = new Date(), m = d.getHours() * 60 + d.getMinutes(); let up, down;
  if (W && W.day && W.day.sunrise) { const f = t => { const x = new Date((t + W.off) * 1000); return x.getUTCHours() * 60 + x.getUTCMinutes(); }; up = f(W.day.sunrise[0]); down = f(W.day.sunset[0]); }
  else { const s = Math.cos((d.getMonth() + d.getDate() / 30 - 5.7) / 12 * 2 * Math.PI); up = 390 - 75 * s; down = 1115 + 78 * s; }
  return m < up - 50 || m >= down + 45 ? 'night' : m < up + 70 ? 'dawn' : m < down - 70 ? 'day' : 'dusk';
}
function scene() {
  const url = P.myphoto ? 'file:///' + P.myphoto : `photos/${part()}.jpg`;
  if (url !== shown) {
    shown = url; const im = new Image(), done = ok => { if (shown !== url || !ok) return; const on = $(face ? 'photoA' : 'photoB'), off = $(face ? 'photoB' : 'photoA'); face ^= 1; on.style.backgroundImage = `url("${url}")`; on.classList.add('on'); off.classList.remove('on'); };
    im.onload = () => done(true); im.onerror = () => { if (P.myphoto) { P.myphoto = ''; scene(); } }; im.src = url;
  }
  const w = P.effect === 'auto' ? (W && Date.now() - W.t < 36e5 && P.showweather ? wet(W.now.weather_code) : '') : P.effect === 'off' ? '' : P.effect;
  fall(w);
}
const cv = $('sky'), cx = cv.getContext('2d'); let mode = '', drops = [], raf = 0, prev = 0;
function fall(w) {
  if (w === mode) return; mode = w; cancelAnimationFrame(raf); cv.style.display = w ? 'block' : 'none'; if (!w) return;
  size(); prev = 0; raf = requestAnimationFrame(frame);
}
function size() {
  cv.width = innerWidth; cv.height = innerHeight; const n = Math.round(innerWidth * innerHeight / (mode === 'rain' ? 9000 : 13000));
  drops = Array.from({ length: n }, () => { const z = Math.random(); return { x: Math.random() * innerWidth, y: Math.random() * innerHeight, z, s: Math.random() * 6.28 }; });
}
function frame(t) {
  raf = requestAnimationFrame(frame); if (t - prev < 30) return;
  const dt = Math.min(.1, (t - prev) / 1000), W0 = cv.width, H0 = cv.height, u = H0 / 1440; prev = t; cx.clearRect(0, 0, W0, H0);
  if (mode === 'rain') {
    cx.lineCap = 'round';
    for (const b of [0, 1, 2]) { cx.beginPath(); cx.strokeStyle = `rgba(215,230,248,${.13 + b * .09})`; cx.lineWidth = (1 + b * .5) * u; for (const d of drops) if ((d.z * 3 | 0) === b) { const v = (900 + d.z * 900) * u; d.y += v * dt; d.x -= v * .12 * dt; if (d.y > H0) { d.y = -40 * u; d.x = Math.random() * W0 * 1.1; } const l = (16 + d.z * 26) * u; cx.moveTo(d.x, d.y); cx.lineTo(d.x + l * .12, d.y - l); } cx.stroke(); }
  } else {
    cx.fillStyle = 'rgba(255,255,255,.8)';
    for (const b of [0, 1, 2]) { cx.globalAlpha = .4 + b * .2; cx.beginPath(); for (const d of drops) if ((d.z * 3 | 0) === b) { d.s += dt; d.y += (45 + d.z * 75) * u * dt; d.x += Math.sin(d.s) * 16 * u * dt; if (d.y > H0 + 8) { d.y = -8; d.x = Math.random() * W0; } const r = (1.3 + d.z * 2.6) * u; cx.moveTo(d.x + r, d.y); cx.arc(d.x, d.y, r, 0, 6.29); } cx.fill(); } cx.globalAlpha = 1;
  }
}
addEventListener('resize', () => { if (mode) size(); });

/* ---------- 음악 ---------- */
let mNote = '', mHold = 0, mTimer = 0;
const M = { title: '', artist: '', state: 0, pos: 0, dur: 0, at: 0 };
// 가수(유튜브면 채널) 이름이 없으면 음악이 아님: 라이엇 클라이언트처럼 화면 속 영상을 미디어로 알리는 프로그램을 거름
function music() {
  $('music').classList.toggle('hide', !(P.showmusic && M.title && M.artist.trim() && M.state !== 0));
  text($('mtitle'), M.title); text($('martist'), mNote || M.artist); $('mplay').classList.toggle('on', M.state === 1); $('mbar').style.visibility = M.dur ? '' : 'hidden'; musicTick();
}
function musicTick() { if (!M.dur) return; const p = M.pos + (M.state === 1 ? (Date.now() - M.at) / 1000 : 0); $('mfill').style.width = Math.min(100, p / M.dur * 100) + '%'; }
const on = (n, f) => { if (typeof window[n] === 'function') window[n](f); };
// 엔진이 곡 바뀜을 빠뜨릴 때가 있음(제목은 옛 곡인데 재생 위치만 새 곡). 받는 곳을 다시 등록하면 엔진이 지금 곡을 처음부터 다시 보내 줌
let mAsked = 0, mCheck = 0, mNews = 0;
function listen() {
  on('wallpaperRegisterMediaPropertiesListener', e => { if (e.title !== M.title && Date.now() - mAsked > 1500) { M.pos = 0; M.at = Date.now(); } mNews = Date.now(); M.title = e.title || ''; M.artist = e.artist || ''; music(); });
  on('wallpaperRegisterMediaThumbnailListener', e => { const s = e.thumbnail || '', ok = s.length > 60; $('mcover').classList.toggle('none', !ok); if (ok) $('mcover').src = s; });
  on('wallpaperRegisterMediaPlaybackListener', e => { if (M.state === 1) { M.pos += (Date.now() - M.at) / 1000; } M.at = Date.now(); M.state = e.state; music(); });
  on('wallpaperRegisterMediaTimelineListener', e => {
    const p = e.position || 0, d = e.duration || 0, turned = M.dur && Math.abs(d - M.dur) >= 1;
    if (!turned && Date.now() - mAsked < 1500) return;   // 다시 물어봐서 온 위치는 오래된 값일 수 있어서, 같은 곡이면 지금 것을 씀
    // 막 옮긴 직후에 늦게 온 옛 위치는 무시해서 바가 되돌아가 보이지 않게 함
    if (!turned && Date.now() < mHold && Math.abs(p - M.pos) > 5) return;
    const back = p < 4 && M.pos + (M.state === 1 ? (Date.now() - M.at) / 1000 : 0) > p + 8;
    M.pos = p; M.dur = d; M.at = Date.now(); music(); if (turned || back) doubt();
  });
}
function doubt(wait = 1500) {   // 곡이 바뀐 것 같은데 제목이 안 오면 다시 물어봄 (3번까지)
  clearTimeout(mCheck); const since = Date.now(), was = M.title;
  const ask = n => { if (M.title !== was || (!n && mNews > since - 1500)) return; mAsked = Date.now(); listen(); if (n < 2) mCheck = setTimeout(ask, 3000, n + 1); };
  mCheck = setTimeout(ask, wait, 0);
}
listen();

// 조작은 도우미가 대신 함 (배경화면은 다른 프로그램의 음악을 직접 못 건드림)
async function media(cmd, at) {
  const h = await helperKey(), c = new AbortController(), t = setTimeout(() => c.abort(), 3000);
  const ok = h && await fetch(`http://127.0.0.1:${h.port}/media`, { method: 'POST', headers: { 'X-Today': h.token }, body: JSON.stringify({ cmd, at, title: M.title }), signal: c.signal }).then(r => r.ok, () => false);
  clearTimeout(t); if (cmd === 'ready') return ok;
  if (!ok) { mNote = L().noHelper; clearTimeout(mTimer); mTimer = setTimeout(() => { mNote = ''; music(); }, 5000); mHold = 0; music(); }
  return ok;
}
$('mprev').onclick = () => { media('prev'); doubt(2500); }; $('mnext').onclick = () => { media('next'); doubt(2500); };
$('mplay').onclick = async () => {
  if (!await media('play')) return;
  const was = M.state, at = Date.now(); if (was === 1) M.pos += (at - M.at) / 1000; M.at = at; M.state = was === 1 ? 2 : 1; music();
};
$('mbar').onmousedown = async e => {
  if (!M.dur || document.body.classList.contains('nohelper')) return; const r = $('mbar').getBoundingClientRect(), f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), old = [M.pos, M.at];
  M.pos = f * M.dur; M.at = Date.now(); mHold = Date.now() + 2500; musicTick();
  if (!await media('seek', f)) { [M.pos, M.at] = old; musicTick(); }
};
let mReady = 0; $('music').onmouseenter = () => { if (M.dur && !document.body.classList.contains('nohelper') && Date.now() - mReady > 6e4) { mReady = Date.now(); media('ready'); } };   // 옮기기를 미리 준비해서 첫 클릭도 빠르게

/* ---------- 배경화면 설정 ---------- */
let cityTimer = 0;
function apply() {
  document.documentElement.lang = P.lang; document.documentElement.style.setProperty('--dim', P.dim / 100);
  document.body.classList.toggle('simple', P.layout === 'clock');
  for (const [id, k] of [['weather', 'showweather'], ['calendar', 'showcalendar'], ['todo', 'showtodo'], ['focus', 'showfocus']]) $(id).classList.toggle('hide', !P[k]);
  clock(); ddays(); yearDraw(); calendar(); todos(); weatherDraw(); remind(new Date(), true); music(); scene();
  if (!F.started) F.left = fLen(); focusDraw();
}
window.wallpaperPropertyListener = {
  applyUserProperties(p) {
    const has = k => p[k] !== undefined && p[k].value !== undefined; let city = false;
    if (has('language')) { const l = p.language.value === 'en' ? 'en' : 'ko'; if (l !== P.lang) { P.lang = l; city = true; } }
    for (const k of ['clock24', 'showweather', 'showcalendar', 'showtodo', 'showfocus', 'showmusic', 'todoreset', 'sound']) if (has(k)) { if (k === 'showweather' && p[k].value && !P[k]) city = true; P[k] = !!p[k].value; }
    for (const k of ['scene', 'effect', 'layout', 'myphoto']) if (has(k)) P[k] = p[k].value || '';
    if (!P.scene) P.scene = 'auto'; if (!P.effect) P.effect = 'auto';
    for (const k of ['focusmin', 'breakmin', 'dim']) if (has(k)) P[k] = +p[k].value || (k === 'dim' ? 0 : 1);
    for (let i = 0; i < 6; i++) if (has('todo' + (i + 1))) P.todo[i] = String(p['todo' + (i + 1)].value || '');
    for (let i = 0; i < 2; i++) { if (has(`dday${i + 1}name`)) P.dday[i][0] = String(p[`dday${i + 1}name`].value || ''); if (has(`dday${i + 1}date`)) P.dday[i][1] = String(p[`dday${i + 1}date`].value || ''); }
    if (has('city')) { const c = String(p.city.value || '').trim() || '서울'; if (c !== P.city) { P.city = c; city = true; } }
    if (has('helperkey')) { const k = String(p.helperkey.value || '').trim().toLowerCase(); if (k !== P.helperkey) { P.helperkey = k; helperSeen(); setTimeout(plan, 500); } }
    apply();
    if (city) { clearTimeout(cityTimer); cityTimer = setTimeout(weather, 900); }
  }
};
focusReset(false); apply(); weather();
let beat = Date.now();
setInterval(() => { if (Date.now() - beat > 4000) doubt(800); beat = Date.now(); clock(); focusTick(); musicTick(); weatherWatch(); }, 1000);   // 멈췄다 깨어났으면 그사이 곡이 바뀌었는지도 확인
setInterval(() => { scene(); weatherDraw(); }, 6e4);
