import React from 'react'
import { isIOS } from './voice.js'

// 文章の欄に付ける 🎤 ボタン。話した言葉を onText に渡す（欄の文の後ろに足すのは呼ぶ側）。
// iPhone・iPad は欄を開いて、キーボードのマイクに案内する
export default function MicButton({ target, onText, disabled }) {
  const [on, setOn] = React.useState(false);
  const [note, setNote] = React.useState('');
  const rec = React.useRef(null);
  React.useEffect(() => () => { try { rec.current?.abort(); } catch { /* 停止失敗は無視 */ } }, []);

  const start = () => {
    setNote('');
    if (isIOS) { target.current?.focus(); setNote('キーボードの🎤を押して話してください'); return; }
    if (on) { try { rec.current?.stop(); } catch { /* 停止失敗は無視 */ } return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setNote('このブラウザは音声入力に対応していません（PCはChromeで）'); return; }
    const r = new SR();
    r.lang = 'ja-JP'; r.continuous = true; r.interimResults = true;
    let timer = null;
    const wait = () => { clearTimeout(timer); timer = setTimeout(() => { try { r.stop(); } catch { /* 停止失敗は無視 */ } }, 5000); };
    r.onstart = wait;
    r.onresult = (e) => {
      let t = '';
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript;
      if (t.trim()) onText(t.trim());
      wait();
    };
    r.onerror = (e) => setNote(e.error === 'not-allowed' ? 'マイクが許可されていません' : e.error === 'no-speech' ? '声が聞き取れませんでした' : e.error === 'aborted' ? '' : '音声入力エラー：' + e.error);
    r.onend = () => { clearTimeout(timer); setOn(false); };
    rec.current = r;
    try { r.start(); setOn(true); } catch { setNote('音声入力を開始できませんでした'); }
  };

  return (
    <span style={{display:"inline-flex",alignItems:"center",gap:6}}>
      <button type="button" onClick={start} disabled={disabled} aria-label="音声で入力"
        style={{padding:"6px 12px",borderRadius:16,border:"1px solid #c4a070",background:on?"#c04040":"#fdf5e8",color:on?"#fff":"#8a6a3a",fontSize:12,fontWeight:700,cursor:disabled?"not-allowed":"pointer",fontFamily:"inherit",whiteSpace:"nowrap"}}>
        {on ? "🎤 聞き取り中（押すと停止）" : "🎤 話す"}
      </button>
      {note && <span style={{fontSize:11,color:"#c04040"}}>{note}</span>}
    </span>
  );
}
