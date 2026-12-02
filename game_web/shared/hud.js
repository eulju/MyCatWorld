// 화면 위 글 · 막대 · 일기장(2D판 · 3D판 같이 씀)
import { DISCOVERIES } from './data.js';

const CSS = `
:root{--paper:#fbf6ec;--ink:#4a3f35;--honey:#e8a93a;--sage:#9db59a;--sky:#9fbfd6;--pink:#e9a7a7;--line:#e3d6c2}
*{box-sizing:border-box}
html,body{margin:0;height:100%;overflow:hidden;background:#2b2622;font-family:"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif;color:var(--ink);user-select:none}
#game{position:fixed;inset:0;display:block;width:100%;height:100%}
.hud{position:fixed;pointer-events:none;z-index:5}
#hud-tl{left:16px;top:14px;background:rgba(251,246,236,.9);border-radius:16px;padding:10px 14px;box-shadow:0 4px 14px rgba(0,0,0,.18);min-width:190px}
#clock{font-size:20px;font-weight:700;display:flex;align-items:center;gap:8px}
#clock .ico{font-size:22px}
#clock .part{font-size:13px;font-weight:600;color:#8a7a6a;margin-left:2px}
#energy{margin-top:8px;height:12px;border-radius:8px;background:#e8dfd0;position:relative;overflow:hidden}
#energy .fill{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#f0c36a,#e8a93a);border-radius:8px;transition:width .3s}
#energy .mark{position:absolute;top:-2px;bottom:-2px;width:2px;background:#b98c6a;opacity:.7}
#energy-label{font-size:11px;color:#8a7a6a;margin-top:3px;display:flex;justify-content:space-between}
#hud-tr{right:16px;top:14px;display:flex;flex-direction:column;gap:8px;align-items:flex-end}
.wish{background:rgba(255,255,255,.93);border-radius:18px;padding:7px 14px 7px 10px;box-shadow:0 3px 10px rgba(0,0,0,.15);display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;position:relative;min-width:200px;transition:transform .3s}
.wish:after{content:"";position:absolute;right:22px;bottom:-6px;border:6px solid transparent;border-top-color:rgba(255,255,255,.93);border-bottom:0}
.wish .wi{font-size:18px}
.wish.done{background:#fff7e0}
.wish .paw{margin-left:auto;font-size:20px;opacity:0;transform:scale(2.4) rotate(-20deg);transition:all .35s cubic-bezier(.3,1.6,.5,1)}
.wish.done .paw{opacity:1;transform:scale(1) rotate(-10deg)}
#hud-bottom{left:50%;bottom:22px;transform:translateX(-50%);display:flex;gap:10px}
.hint{background:rgba(74,63,53,.82);color:#fff7ea;border-radius:12px;padding:6px 12px;font-size:14px;font-weight:600}
.hint b{background:#fff7ea;color:#4a3f35;border-radius:6px;padding:1px 7px;margin-right:6px;font-size:12px}
#toast{left:50%;top:18%;transform:translate(-50%,0);background:rgba(255,250,235,.96);border-radius:14px;padding:10px 18px;font-weight:700;box-shadow:0 6px 18px rgba(0,0,0,.2);opacity:0;transition:opacity .4s, transform .4s}
#toast.show{opacity:1;transform:translate(-50%,-8px)}
#room-label{left:50%;top:14px;transform:translateX(-50%);background:rgba(251,246,236,.75);border-radius:10px;padding:4px 12px;font-size:13px;font-weight:700;color:#7a6a5a}
.modal{position:fixed;inset:0;z-index:20;display:none;align-items:center;justify-content:center;background:rgba(40,30,25,.45)}
.modal.show{display:flex}
.page{background:var(--paper);border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.35);width:min(860px,94vw);max-height:92vh;overflow:auto;padding:26px 30px;display:grid;grid-template-columns:1fr 1fr;gap:26px;position:relative;
  background-image:repeating-linear-gradient(transparent 0 31px,#efe4d2 31px 32px)}
.page:before{content:"";position:absolute;left:50%;top:18px;bottom:18px;width:2px;background:#e6d8c3}
.page h2{margin:0 0 10px;font-size:22px}
.page h3{margin:14px 0 6px;font-size:15px;color:#8a6a4a}
.dw{padding:6px 0;border-bottom:1px dashed #e2d3bd}
.dw .t{font-weight:700;font-size:15px}
.dw .h{font-size:13px;color:#7a6a5a;margin-top:2px}
.dw .s{float:right;font-size:22px}
.grid12{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.disc{border:2px dashed #dccbb0;border-radius:10px;min-height:52px;font-size:11px;padding:4px;text-align:center;display:flex;align-items:center;justify-content:center;color:#b7a58c}
.disc.got{border-style:solid;border-color:var(--honey);background:#fff6df;color:#5a4a3a;font-weight:700}
.line{margin-top:12px;font-size:16px;font-weight:700;background:#fff;border-radius:14px;padding:10px 14px;position:relative}
.scene{margin-top:8px;border-radius:10px;overflow:hidden;background:#e9e0d0;min-height:120px;display:flex;align-items:center;justify-content:center}
.scene img{width:100%;display:block}
.btns{display:flex;gap:10px;margin-top:14px}
button.b{pointer-events:auto;border:0;border-radius:12px;padding:10px 18px;font-size:15px;font-weight:700;cursor:pointer;background:var(--honey);color:#fff;box-shadow:0 3px 0 #c58a26}
button.b.alt{background:#cdbfa9;box-shadow:0 3px 0 #a99a83}
.big-stamp{font-size:44px;text-align:center;color:#d0473a;transform:rotate(-12deg);font-weight:900;margin-top:6px}
#title{position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 40% 70%,#fff4d6 0,#f3dcb0 40%,#d8b98c 100%)}
#title h1{font-size:52px;margin:0;color:#5a4433;letter-spacing:2px}
#title .sub{font-size:16px;color:#7a6250;margin:8px 0 18px}
#title img{max-height:34vh;filter:drop-shadow(0 10px 12px rgba(0,0,0,.25))}
#title .keys{margin-top:16px;font-size:13px;color:#7a6250;text-align:center;line-height:1.7}
#title label{margin-top:10px;font-size:13px;color:#7a6250}
#loading{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:#f3e6cf;font-size:18px;font-weight:700;color:#7a6250}
#ask .card{background:var(--paper);border-radius:16px;padding:22px 28px;text-align:center;font-size:18px;font-weight:700}
`;

export class HUD {
  constructor(opts = {}) {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const html = `
<div class="hud" id="hud-tl"><div id="clock"><span class="ico">☀</span><span class="tm">오전 7:00</span><span class="part">아침</span></div>
 <div id="energy"><div class="fill"></div><div class="mark"></div></div><div id="energy-label"><span>기운</span><span class="v">80</span></div></div>
<div class="hud" id="room-label">안방</div>
<div class="hud" id="hud-tr"></div>
<div class="hud" id="hud-bottom"></div>
<div class="hud" id="toast"></div>
<div class="modal" id="diary"><div class="page" id="diary-page"></div></div>
<div class="modal" id="ask"><div class="card"><div id="ask-text">여기서 잘까?</div><div class="btns" style="justify-content:center"><button class="b" id="ask-yes">응 (Y)</button><button class="b alt" id="ask-no">아니 (N)</button></div></div></div>`;
    const wrap = document.createElement('div'); wrap.innerHTML = html; document.body.appendChild(wrap);
    this.$ = id => document.getElementById(id);
    this.hintUse = {};
    this.toastT = null;
  }
  setClock(timeLabel, part, isSun) {
    const c = this.$('clock');
    c.querySelector('.tm').textContent = timeLabel;
    c.querySelector('.part').textContent = part;
    c.querySelector('.ico').textContent = isSun ? '☀' : '☾';
  }
  setEnergy(v, sleepyAt) {
    this.$('energy').querySelector('.fill').style.width = Math.max(0, Math.min(100, v)) + '%';
    this.$('energy').querySelector('.fill').style.background = v <= sleepyAt ? 'linear-gradient(90deg,#b9a6d6,#9d8cc4)' : '';
    this.$('energy').querySelector('.mark').style.left = sleepyAt + '%';
    this.$('energy-label').querySelector('.v').textContent = Math.round(v) + (v <= sleepyAt ? ' · 졸려' : '');
  }
  setRoom(name) { this.$('room-label').textContent = name; }
  setWishes(list) {
    const box = this.$('hud-tr'); box.innerHTML = '';
    for (const w of list) {
      const d = document.createElement('div'); d.className = 'wish' + (w.done ? ' done' : ''); d.id = 'wish-' + w.id;
      d.innerHTML = `<span class="wi">${w.icon}</span><span>${w.text}</span><span class="paw">🐾</span>`;
      box.appendChild(d);
    }
  }
  stamp(id) { const d = this.$('wish-' + id); if (d) d.classList.add('done'); }
  /** hints: [{key:'E', text:'툭 치기', id:'swat'}] — 같은 안내는 3번 쓰면 사라진다 */
  setHints(hints) {
    const box = this.$('hud-bottom');
    const shown = hints.filter(h => (this.hintUse[h.id] || 0) < 3).slice(0, 2);
    const sig = shown.map(h => h.id + h.text).join(',');
    if (sig === this._sig) return; this._sig = sig;
    box.innerHTML = shown.map(h => `<div class="hint"><b>${h.key}</b>${h.text}</div>`).join('');
  }
  used(id) { this.hintUse[id] = (this.hintUse[id] || 0) + 1; this._sig = null; }
  toast(text, sec = 2.4) {
    const t = this.$('toast'); t.textContent = text; t.classList.add('show');
    clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove('show'), sec * 1000);
  }
  ask(text, cb) {
    this.$('ask-text').textContent = text; this.$('ask').classList.add('show');
    const done = v => { this.$('ask').classList.remove('show'); window.removeEventListener('keydown', kh, true); cb(v); };
    const kh = e => { if (e.code === 'KeyY' || e.code === 'Enter') { e.stopPropagation(); done(true); } if (e.code === 'KeyN' || e.code === 'Escape') { e.stopPropagation(); done(false); } };
    window.addEventListener('keydown', kh, true);
    this.$('ask-yes').onclick = () => done(true); this.$('ask-no').onclick = () => done(false);
  }
  diaryOpen() { return this.$('diary').classList.contains('show'); }
  /** 일기장. final=true면 하루 끝(다시 하기 · 끝내기 버튼) */
  showDiary(d, { final = false, sceneImg = null, onAgain, onQuit, onClose } = {}) {
    const p = this.$('diary-page');
    const wishes = d.wishes.map(w => `<div class="dw"><span class="s">${w.done ? '🐾' : '◌'}</span>
      <div class="t">${w.icon} ${w.text}</div>
      <div class="h">· ${w.a ? '✔ ' : ''}${w.hintA}</div>
      <div class="h">· ${w.b ? '✔ ' + w.hintB : '???'}</div></div>`).join('');
    const disc = d.all.map(x => `<div class="disc ${x.got ? 'got' : ''}" title="${x.got ? x.where : ''}">${x.got ? x.name : '?'}</div>`).join('');
    p.innerHTML = `<div><h2>${d.date} 미룡이 일기</h2><h3>오늘의 소원</h3>${wishes}
       ${final ? `<h3>미룡이 한마디</h3><div class="line">"${d.line}"</div>` : ''}
       ${final && d.perfect ? '<div class="big-stamp">🐾 완벽한 하루!</div>' : ''}</div>
       <div><h3>오늘 찾은 것 (${d.found.length} / ${d.all.length})</h3><div class="grid12">${disc}</div>
       ${final ? `<h3>오늘의 한 장면 — ${d.scene || ''}에서 잠듦</h3><div class="scene">${sceneImg ? `<img src="${sceneImg}">` : ''}</div>` : ''}
       <div class="btns">${final ? '<button class="b" id="d-again">다시 하기</button><button class="b alt" id="d-quit">끝내기</button>' : '<button class="b alt" id="d-close">닫기 (Tab)</button>'}</div></div>`;
    this.$('diary').classList.add('show');
    if (final) { this.$('d-again').onclick = () => { this.hideDiary(); onAgain && onAgain(); }; this.$('d-quit').onclick = () => { onQuit && onQuit(); }; }
    else this.$('d-close').onclick = () => { this.hideDiary(); onClose && onClose(); };
  }
  hideDiary() { this.$('diary').classList.remove('show'); }
  title({ name, sub, img, keys, onStart }) {
    const t = document.createElement('div'); t.id = 'title';
    t.innerHTML = `<h1>${name}</h1><div class="sub">${sub}</div>${img ? `<img src="${img}">` : ''}
      <div class="btns"><button class="b" id="t-start">시작</button><button class="b alt" id="t-quit" onclick="location.href='../index.html'">끝내기</button></div>
      <label>소리 크기 <input type="range" id="t-vol" min="0" max="1" step="0.05" value="0.6"></label>
      <div class="keys">${keys}</div>`;
    document.body.appendChild(t);
    const go = () => { const v = +this.$('t-vol').value; t.remove(); window.removeEventListener('keydown', kh); onStart(v); };
    const kh = e => { if (e.code === 'Enter' || e.code === 'Space') go(); };
    window.addEventListener('keydown', kh);
    this.$('t-start').onclick = go;
  }
  loading(on, text = '미룡이가 기지개 켜는 중…') {
    let l = this.$('loading');
    if (on) { if (!l) { l = document.createElement('div'); l.id = 'loading'; document.body.appendChild(l); } l.textContent = text; }
    else if (l) l.remove();
  }
}
export { DISCOVERIES };
