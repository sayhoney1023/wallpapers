// 두벌식 자모를 글자로 모으고, 문장에서 시간을 읽어 내는 도구
const Hangul = (() => {
  const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
  const V2 = { ㅗㅏ: 'ㅘ', ㅗㅐ: 'ㅙ', ㅗㅣ: 'ㅚ', ㅜㅓ: 'ㅝ', ㅜㅔ: 'ㅞ', ㅜㅣ: 'ㅟ', ㅡㅣ: 'ㅢ' }, C2 = { ㄱㅅ: 'ㄳ', ㄴㅈ: 'ㄵ', ㄴㅎ: 'ㄶ', ㄹㄱ: 'ㄺ', ㄹㅁ: 'ㄻ', ㄹㅂ: 'ㄼ', ㄹㅅ: 'ㄽ', ㄹㅌ: 'ㄾ', ㄹㅍ: 'ㄿ', ㄹㅎ: 'ㅀ', ㅂㅅ: 'ㅄ' };
  const isC = k => CHO.includes(k), isV = k => JUNG.includes(k);
  // keys: 누른 순서대로의 자모나 글자 → 완성된 문장
  function compose(keys) {
    let out = '', c = '', v = '', j = [];
    const flush = () => { if (c && v) out += String.fromCharCode(0xac00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(j.length === 2 ? C2[j.join('')] : j[0] || '')); else out += c + v; c = v = ''; j = []; };
    for (const k of keys) {
      if (isV(k)) {
        if (j.length) { const m = j.pop(); flush(); c = m; v = k; }            // 받침이 다음 글자의 첫소리로 넘어감
        else if (v) { if (V2[v + k]) v = V2[v + k]; else { flush(); v = k; } }
        else v = k;
      } else if (isC(k)) {
        if (c && v) { if (!j.length && JONG.includes(k)) j = [k]; else if (j.length === 1 && C2[j[0] + k]) j.push(k); else { flush(); c = k; } }
        else { flush(); c = k; }
      } else { flush(); out += k; }
    }
    flush(); return out;
  }
  // "오후 3시 반 치과" → { time: '15:30', text: '치과' }
  // now: 오늘 일정이면 지금 시각(분). 오전·오후를 안 썼을 때 이미 지난 시각을 피함
  function readTime(s, now = -1) {
    const src = s.trim(), done = (h, m, rest) => { const t = rest.replace(/\s+/g, ' ').trim(); return h < 24 && m < 60 && t ? { time: String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'), text: t } : { time: '', text: src }; };
    let r = /(?:(?:^|(?<=\s))(오전|오후|아침|저녁|밤|낮|새벽)\s*|(?<![\d:.]))(\d{1,2})\s*시(?!간|즌|리즈|장|청|작|험|합)(?:\s*(\d{1,2})\s*분|\s*(반)(?!찬|납|지|품|려|상))?(?:(?:에|부터)(?!어|스))?/.exec(src);
    if (r) { let h = +r[2]; const p = r[1]; if (h > 24) return { time: '', text: src }; if ((p === '오후' || p === '저녁' || p === '낮' || p === '밤') && h < 12 && !(p === '밤' && h < 6) && !(p === '낮' && h > 6)) h += 12; if ((p === '오전' || p === '새벽' || p === '아침' || p === '밤') && h === 12) h = 0; if (!p && h >= 1 && h <= 11) {
        const t = src.slice(0, r.index) + ' ' + src.slice(r.index + r[0].length), m = r[4] ? 30 : +(r[3] || 0);
        if (/오전|아침|조식|새벽|출근|기상/.test(t)) ; else if (h <= 6 || /오후|저녁|야식|퇴근|회식|심야|(?<![가-힣])(?:밤|술)/.test(t) || (now > h * 60 + m && now < (h + 12) * 60 + m)) h += 12;
      } return done(h % 24, r[4] ? 30 : +(r[3] || 0), src.slice(0, r.index) + ' ' + src.slice(r.index + r[0].length)); }
    r = /(?:^|\s)(오전|오후)?\s*(\d{1,2}):(\d{2})(?!\d)\s*(am|pm)?/i.exec(src) || /(?:^|\s)()(\d{1,2})()\s*(am|pm)(?=\s|$)/i.exec(src);
    if (r) { let h = +r[2]; const pm = r[1] === '오후' || /pm/i.test(r[4] || ''), am = r[1] === '오전' || /am/i.test(r[4] || ''); if (pm && h < 12) h += 12; if (am && h === 12) h = 0; return done(h, +(r[3] || 0), src.slice(0, r.index) + ' ' + src.slice(r.index + r[0].length)); }
    return { time: '', text: src };
  }
  return { compose, readTime };
})();
if (typeof module !== 'undefined') module.exports = Hangul;
