// 音声入力の共通部分（占いの入口の voice.js と同じ中身。直したら両方直す）

// 漢数字（五十五・一九八〇・千九百八十）を数に直す
function kanjiNum(s) {
  const D = { '〇': 0, '零': 0, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
  const U = { '十': 10, '百': 100, '千': 1000 };
  if (!/[十百千]/.test(s)) return Number([...s].map(c => D[c]).join(''));
  let n = 0, cur = 0;
  for (const c of s) { if (c in D) cur = D[c]; else { n += (cur || 1) * U[c]; cur = 0; } }
  return n + cur;
}

// 話した言葉（または打った文）から、名前・生年月日・時刻・性別を取り出す。
// 例：「山田花子 昭和55年5月5日 朝7時30分 女性」「1980/5/5 7:30」。取れなかったものは null
export function parseBirth(raw) {
  let t = (raw || '').replace(/[０-９：／]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
  t = t.replace(/(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})(?!\d)/, '$1年$2月$3日').replace(/(\d{1,2}):(\d{2})/, '$1時$2分');
  t = t.replace(/[\s\u3000、。．，,.]/g, '');
  t = t.replace(/[〇零一二三四五六七八九十百千]+(?=年|月|日|時|分)/g, s => String(kanjiNum(s)));
  let year = null, month = null, day = null, hour = null, minute = null, from = -1, to = -1;
  const g = /(\d{4})年の?(\d{1,2})月の?(\d{1,2})日/.exec(t);
  const w = /(明治|大正|昭和|平成|令和)(元|\d{1,2})年の?(\d{1,2})月の?(\d{1,2})日/.exec(t);
  const m = g || w;
  if (g) { year = +g[1]; month = +g[2]; day = +g[3]; }
  else if (w) {
    year = ({ 明治: 1867, 大正: 1911, 昭和: 1925, 平成: 1988, 令和: 2018 })[w[1]] + (w[2] === '元' ? 1 : +w[2]);
    month = +w[3]; day = +w[4];
  }
  if (m) { from = m.index; to = from + m[0].length; }
  const rest = to > 0 ? t.slice(to) : t;
  const tm = /(午前|午後|朝|昼|夕方|夜|晩|AM|PM|am|pm)?の?(\d{1,2})時(半|(\d{1,2})分)?/.exec(rest);
  if (tm) {
    let h = +tm[2];
    const mi = tm[3] === '半' ? 30 : (tm[4] ? +tm[4] : 0), a = (tm[1] || '').toLowerCase();
    if ((a === '午後' || a === 'pm') && h < 12) h += 12;
    if (a === '昼' && h >= 1 && h <= 5) h += 12;
    if ((a === '夕方' || a === '夜' || a === '晩') && h >= 4 && h < 12) h += 12;
    if ((a === '午前' || a === 'am') && h === 12) h = 0;
    if (h <= 23 && mi <= 59) { hour = h; minute = mi; }
  }
  let name = from > 0 ? t.slice(0, from) : (m ? '' : t);
  name = name.replace(/^(名前|氏名|お名前)は?/, '')
    .replace(/(の?(生年月日|誕生日)は?|を?(占って|うらなって|鑑定して?|見て|みて)(ください)?)$/, '')
    .replace(/(男性|女性|男の子|女の子)$/, '').replace(/(です|は)$/, '').replace(/(さん|様|さま|君|くん|ちゃん)$/, '');
  // 名前の中の「男」「女」（敏男など）は性別とみない
  const s = m ? (/(男性|女性|男の子|女の子)$/.exec(t.slice(0, from)) || [''])[0] + rest : t;
  const f = /(女性|女の子|女の方)/.test(s) || (m && /女/.test(rest)), ma = /(男性|男の子|男の方)/.test(s) || (m && /男/.test(rest));
  return { name, year, month, day, hour, minute, gender: f ? 'female' : ma ? 'male' : null };
}

// iOS Safariの webkitSpeechRecognition は「聞き取り中」で固まるため使わず、キーボードのマイクに案内する
export const isIOS = typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent)
  || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)));
