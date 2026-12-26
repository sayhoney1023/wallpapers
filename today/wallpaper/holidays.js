// 대한민국 공휴일 계산 (2026년 개정: 노동절, 제헌절 포함). 선거일과 임시공휴일은 들어 있지 않음
const Holidays = (() => {
  const cache = {}, DAY = 864e5;
  const key = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  let lunar = null;
  try { lunar = new Intl.DateTimeFormat('en-u-ca-dangi', { month: 'numeric', day: 'numeric' }); } catch (e) {}
  // 음력 m월 d일이 양력 며칠인지 찾음 (윤달은 '5bis'처럼 나와서 걸러짐)
  function fromLunar(y, m, d, from, to) {
    if (!lunar) return null;
    for (let t = new Date(y, from, 1); t < new Date(y, to, 1); t = new Date(+t + DAY)) {
      const p = lunar.formatToParts(t), g = k => (p.find(x => x.type === k) || {}).value;
      if (g('month') === String(m) && g('day') === String(d)) return new Date(t.getFullYear(), t.getMonth(), t.getDate());
    }
    return null;
  }
  function year(y) {
    if (cache[y]) return cache[y];
    const map = {}, sub = [];
    const add = (d, ko, en) => { const k = key(d); map[k] = map[k] ? { ko: map[k].ko + ', ' + ko, en: map[k].en + ', ' + en, n: map[k].n + 1 } : { ko, en, n: 1 }; };
    const fix = (m, d, ko, en, type) => { const t = new Date(y, m - 1, d); add(t, ko, en); if (type) sub.push([[t], ko, en, type]); };
    fix(1, 1, '새해 첫날', "New Year's Day");
    fix(3, 1, '삼일절', 'Independence Movement Day', 'weekend');
    if (y >= 2026) fix(5, 1, '노동절', 'Labor Day', 'weekend');
    fix(5, 5, '어린이날', "Children's Day", 'weekend');
    fix(6, 6, '현충일', 'Memorial Day');
    if (y >= 2026) fix(7, 17, '제헌절', 'Constitution Day', 'weekend');
    fix(8, 15, '광복절', 'Liberation Day', 'weekend');
    fix(10, 3, '개천절', 'National Foundation Day', 'weekend');
    fix(10, 9, '한글날', 'Hangul Day', 'weekend');
    fix(12, 25, '성탄절', 'Christmas Day', 'weekend');
    const b = fromLunar(y, 4, 8, 3, 6);
    if (b) { add(b, '부처님오신날', "Buddha's Birthday"); sub.push([[b], '부처님오신날', "Buddha's Birthday", 'weekend']); }
    for (const [m, d, a, z, ko, en] of [[1, 1, 0, 2, '설날', 'Seollal'], [8, 15, 8, 10, '추석', 'Chuseok']]) {
      const c = fromLunar(y, m, d, a, z);
      if (!c) continue;
      const days = [-1, 0, 1].map(n => new Date(c.getFullYear(), c.getMonth(), c.getDate() + n));
      days.forEach((t, i) => add(t, i === 1 ? ko : ko + ' 연휴', i === 1 ? en : en + ' holiday'));
      sub.push([days, ko, en, 'sunday']);
    }
    sub.sort((p, q) => p[0][0] - q[0][0]);
    for (const [days, ko, en, type] of sub) {
      const hit = days.some(t => t.getDay() === 0 || (type === 'weekend' && t.getDay() === 6) || map[key(t)].n > 1);
      if (!hit) continue;
      for (const t of days) if (map[key(t)].n > 1) map[key(t)].n = 1;   // 두 공휴일이 겹쳐도 대체공휴일은 하루
      let t = days[days.length - 1];
      do t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1); while (t.getDay() === 0 || t.getDay() === 6 || map[key(t)]);
      map[key(t)] = { ko: '대체공휴일(' + ko + ')', en: 'Substitute holiday (' + en + ')', n: 1 };
    }
    return cache[y] = map;
  }
  return { get: d => year(d.getFullYear())[key(d)] || null, year };
})();
if (typeof module !== 'undefined') module.exports = Holidays;
