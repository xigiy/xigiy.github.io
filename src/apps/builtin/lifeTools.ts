import { copyText, toast, ensureLib } from '../helpers';

type Mount = (el: HTMLElement) => void;

export const lifeTools: Record<string, Mount> = {
  'clock-timer': (el) => {
    el.innerHTML = `
      <div class="tool-intro">极简大屏时钟，支持倒计时。</div>
      <div class="inline-btn-row">
        <button class="btn btn-outline" id="ct-clock">时钟</button>
        <button class="btn btn-outline" id="ct-cd">倒计时</button>
      </div>
      <input class="inline-input" id="ct-min" type="number" placeholder="倒计时分钟" value="5" style="display:none" />
      <div class="timer-display" id="ct-out">00:00:00</div>
      <div class="inline-btn-row"><button class="btn" id="ct-full">全屏显示</button></div>`;
    let mode: 'clock' | 'cd' = 'clock';
    let endAt = 0; let timer: number | null = null;
    const out = el.querySelector('#ct-out') as HTMLElement;
    const minInp = el.querySelector('#ct-min') as HTMLInputElement;
    const tick = () => {
      if (mode === 'clock') { out.textContent = new Date().toLocaleTimeString('zh-CN', { hour12: false }); return; }
      const left = Math.max(0, endAt - Date.now());
      const s = Math.floor(left / 1000);
      const hh = String(Math.floor(s / 3600)).padStart(2, '0');
      const mm = String(Math.floor(s % 3600 / 60)).padStart(2, '0');
      const ss = String(s % 60).padStart(2, '0');
      out.textContent = `${hh}:${mm}:${ss}`;
      if (left === 0 && timer) { clearInterval(timer); timer = null; toast('倒计时结束'); }
    };
    setInterval(tick, 1000); tick();
    el.querySelector('#ct-clock')!.addEventListener('click', () => { mode = 'clock'; minInp.style.display = 'none'; if (timer) { clearInterval(timer); timer = null; } tick(); });
    el.querySelector('#ct-cd')!.addEventListener('click', () => { mode = 'cd'; minInp.style.display = 'block'; });
    minInp.addEventListener('input', () => {
      const m = parseFloat(minInp.value) || 0; endAt = Date.now() + m * 60000;
      if (timer) clearInterval(timer); timer = setInterval(tick, 250); tick();
    });
    el.querySelector('#ct-full')!.addEventListener('click', () => out.requestFullscreen?.());
  },

  pomodoro: (el) => {
    el.innerHTML = `
      <div class="tool-intro">25 分钟工作、5 分钟休息的番茄工作法。</div>
      <div class="timer-display" id="pm-out">25:00</div>
      <div class="timer-progress" style="height:6px;background:var(--line);border-radius:3px;overflow:hidden;margin-bottom:12px"><div id="pm-bar" style="height:100%;background:#22c55e;width:100%;transform-origin:left"></div></div>
      <div class="inline-btn-row"><button class="btn" id="pm-start">开始</button><button class="btn btn-outline" id="pm-pause">暂停</button><button class="btn btn-outline" id="pm-reset">重置</button></div>`;
    const out = el.querySelector('#pm-out') as HTMLElement;
    const bar = el.querySelector('#pm-bar') as HTMLElement;
    let work = true, total = 25 * 60, left = total, timer: number | null = null;
    const render = () => {
      const m = String(Math.floor(left / 60)).padStart(2, '0'), s = String(left % 60).padStart(2, '0');
      out.textContent = `${m}:${s}`; bar.style.transform = `scaleX(${left / total})`;
      bar.style.background = work ? '#22c55e' : '#3b82f6';
    };
    const start = () => { if (timer) return; timer = window.setInterval(() => { left--; if (left <= 0) { work = !work; total = work ? 25 * 60 : 5 * 60; left = total; toast(work ? '开始工作' : '休息一下'); } render(); }, 1000); };
    el.querySelector('#pm-start')!.addEventListener('click', start);
    el.querySelector('#pm-pause')!.addEventListener('click', () => { if (timer) { clearInterval(timer); timer = null; } });
    el.querySelector('#pm-reset')!.addEventListener('click', () => { if (timer) { clearInterval(timer); timer = null; } work = true; total = 25 * 60; left = total; render(); });
    render();
  },

  'random-picker': (el) => {
    el.innerHTML = `
      <div class="tool-intro">输入选项，带滚动特效随机抽取。</div>
      <textarea class="inline-input" id="rp-in" placeholder="每行一个选项" style="height:90px;resize:vertical">甲\n乙\n丙\n丁</textarea>
      <button class="btn" id="rp-go" style="width:100%">开始抽取</button>
      <div class="decision-result" id="rp-out" style="margin-top:12px">准备就绪</div>`;
    const out = el.querySelector('#rp-out') as HTMLElement;
    el.querySelector('#rp-go')!.addEventListener('click', () => {
      const opts = (el.querySelector('#rp-in') as HTMLTextAreaElement).value.split('\n').map(s => s.trim()).filter(Boolean);
      if (!opts.length) return toast('请输入选项', 'error');
      let i = 0; const scroll = window.setInterval(() => { out.textContent = opts[i++ % opts.length]; }, 70);
      setTimeout(() => { clearInterval(scroll); out.textContent = '🎉 ' + opts[Math.floor(Math.random() * opts.length)]; }, 1600);
    });
  },

  totp: (el) => {
    el.innerHTML = `
      <div class="tool-intro">纯前端 TOTP 生成器（RFC 6238），输入 otpauth 链接或密钥。</div>
      <input class="inline-input" id="totp-in" placeholder="otpauth://totp/... 或 Base32 密钥" />
      <div class="totp-display" id="totp-out">------</div>
      <div class="totp-timer"><div class="totp-timer-bar" id="totp-bar"></div></div>
      <div class="totp-label" id="totp-label">等待输入密钥</div>`;
    const input = el.querySelector('#totp-in') as HTMLInputElement;
    const out = el.querySelector('#totp-out') as HTMLElement;
    const bar = el.querySelector('#totp-bar') as HTMLElement;
    const label = el.querySelector('#totp-label') as HTMLElement;
    let secret = '';
    const setSecret = (v: string) => {
      try { if (v.startsWith('otpauth://')) { const p = new URL(v).searchParams.get('secret'); secret = p || ''; label.textContent = decodeURIComponent(new URL(v).pathname.slice(1)) || 'TOTP'; } else secret = v.trim().toUpperCase(); }
      catch { secret = v.trim().toUpperCase(); }
      if (!secret) label.textContent = '未找到密钥';
    };
    input.addEventListener('input', () => setSecret(input.value));
    const tick = () => {
      const period = 30; const remain = period - Math.floor(Date.now() / 1000) % period;
      bar.style.transform = `scaleX(${remain / period})`;
      if (secret) { try { out.textContent = genTOTP(secret); label.style.color = ''; if (label.textContent === '未找到密钥') label.textContent = '点击验证码复制'; } catch { out.textContent = '无效密钥'; } }
    };
    out.style.cursor = 'pointer';
    out.addEventListener('click', () => { if (out.textContent !== '------') copyText(out.textContent!); });
    setInterval(tick, 500); tick();

    function genTOTP(b32: string): string {
      const key = base32ToBytes(b32);
      const counter = Math.floor(Date.now() / 1000 / 30);
      const buf = new ArrayBuffer(8); const dv = new DataView(buf);
      dv.setUint32(4, counter, false);
      // 简化的同步 HMAC-SHA1（用 Web Crypto 异步不便，这里用同步实现）
      const hmac = hmacSha1(key, new Uint8Array(buf));
      const offset = hmac[hmac.length - 1] & 0x0f;
      const code = ((hmac[offset] & 0x7f) << 24 | (hmac[offset + 1] & 0xff) << 16 | (hmac[offset + 2] & 0xff) << 8 | (hmac[offset + 3] & 0xff)) % 1000000;
      return String(code).padStart(6, '0');
    }
    function base32ToBytes(b32: string): Uint8Array {
      const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
      const clean = b32.replace(/=+$/, '').replace(/\s/g, '').toUpperCase();
      const out: number[] = []; let bits = 0, value = 0;
      for (const ch of clean) { const idx = A.indexOf(ch); if (idx < 0) continue; value = (value << 5) | idx; bits += 5; if (bits >= 8) { out.push((value >>> (bits - 8)) & 0xff); bits -= 8; } }
      return new Uint8Array(out);
    }
    function hmacSha1(key: Uint8Array, msg: Uint8Array): Uint8Array {
      const block = 64;
      let k = key.length > block ? sha1(key) : key;
      const kp = new Uint8Array(block); kp.set(k);
      const ipad = new Uint8Array(block), opad = new Uint8Array(block);
      for (let i = 0; i < block; i++) { ipad[i] = kp[i] ^ 0x36; opad[i] = kp[i] ^ 0x5c; }
      const inner = new Uint8Array(block + msg.length); inner.set(ipad); inner.set(msg, block);
      const innerHash = sha1(inner);
      const outer = new Uint8Array(block + innerHash.length); outer.set(opad); outer.set(innerHash, block);
      return sha1(outer);
    }
    function sha1(data: Uint8Array): Uint8Array {
      const ml = data.length * 8;
      const withOne = data.length + 1;
      const padLen = (withOne % 64 <= 56) ? (56 - withOne % 64) : (64 + 56 - withOne % 64);
      const total = withOne + padLen + 8;
      const m = new Uint8Array(total); m.set(data); m[data.length] = 0x80;
      const dv = new DataView(m.buffer); dv.setUint32(total - 8, Math.floor(ml / 0x100000000), false); dv.setUint32(total - 4, ml >>> 0, false);
      let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
      const w = new Int32Array(80);
      const rot = (n: number, s: number) => (n << s) | (n >>> (32 - s));
      for (let off = 0; off < total; off += 64) {
        for (let i = 0; i < 16; i++) w[i] = dv.getInt32(off + i * 4, false);
        for (let i = 16; i < 80; i++) w[i] = rot(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
        let a = h0, b = h1, c = h2, d = h3, e = h4;
        for (let i = 0; i < 80; i++) {
          let f: number, k: number;
          if (i < 20) { f = (b & c) | (~b & d); k = 0x5a827999; }
          else if (i < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
          else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
          else { f = b ^ c ^ d; k = 0xca62c1d6; }
          const temp = (rot(a, 5) + f + e + k + w[i]) | 0;
          e = d; d = c; c = rot(b, 30); b = a; a = temp;
        }
        h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0; h4 = (h4 + e) | 0;
      }
      const res = new Uint8Array(20); const rdv = new DataView(res.buffer);
      [h0, h1, h2, h3, h4].forEach((h, i) => rdv.setUint32(i * 4, h, false));
      return res;
    }
  },

  'todo-board': (el) => {
    el.innerHTML = `
      <div class="tool-intro">日历格子管理每日待办，同时一键打卡。数据保存在浏览器本地。</div>
      <div class="tb-head">
        <button class="tb-nav" id="tb-prev">‹</button>
        <span class="tb-month" id="tb-month"></span>
        <button class="tb-nav" id="tb-next">›</button>
      </div>
      <div class="tb-week"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>
      <div class="todo-grid" id="tb-grid"></div>
      <div class="tb-panel">
        <div class="tb-panel-head"><span class="tb-date" id="tb-date"></span><button class="tb-mark" id="tb-mark">打卡</button></div>
        <div id="tb-todos" class="todo-list"></div>
        <div class="inline-btn-row" style="margin-top:8px"><input class="inline-input" id="tb-new" placeholder="添加当天待办..." style="flex:1;margin:0" /><button class="btn btn-sm" id="tb-add">添加</button></div>
        <div class="tb-stats" id="tb-stats"></div>
      </div>`;
    const KEY = 'vwos_todo_store';
    interface Store { marks: Record<string, boolean>; todos: Record<string, { text: string; done: boolean }[]> }
    let store: Store;
    try { store = JSON.parse(localStorage.getItem(KEY) || '{"marks":{},"todos":{}}'); } catch { store = { marks: {}, todos: {} }; }
    const save = () => localStorage.setItem(KEY, JSON.stringify(store));
    const pad = (n: number) => String(n).padStart(2, '0');
    const keyOf = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
    let viewY = new Date().getFullYear(), viewM = new Date().getMonth();
    const today = new Date();
    let selected = keyOf(today.getFullYear(), today.getMonth(), today.getDate());

    const render = () => {
      (el.querySelector('#tb-month') as HTMLElement).textContent = `${viewY} 年 ${viewM + 1} 月`;
      const grid = el.querySelector('#tb-grid') as HTMLElement; grid.innerHTML = '';
      const first = new Date(viewY, viewM, 1);
      const startDow = (first.getDay() + 6) % 7;
      const days = new Date(viewY, viewM + 1, 0).getDate();
      for (let i = 0; i < startDow; i++) { const b = document.createElement('div'); b.className = 'tb-cell blank'; grid.appendChild(b); }
      for (let d = 1; d <= days; d++) {
        const k = keyOf(viewY, viewM, d);
        const cell = document.createElement('div');
        cell.className = 'tb-cell' + (k === selected ? ' selected' : '') + (store.marks[k] ? ' marked' : '') + (k === keyOf(today.getFullYear(), today.getMonth(), today.getDate()) ? ' today' : '');
        cell.textContent = String(d);
        const todos = store.todos[k] || [];
        if (todos.length) { const dots = document.createElement('div'); dots.className = 'tb-dots'; todos.forEach(() => { const i2 = document.createElement('i'); dots.appendChild(i2); }); cell.appendChild(dots); }
        cell.onclick = () => { selected = k; render(); };
        grid.appendChild(cell);
      }
      (el.querySelector('#tb-date') as HTMLElement).textContent = selected;
      const markBtn = el.querySelector('#tb-mark') as HTMLButtonElement;
      const marked = !!store.marks[selected];
      markBtn.className = 'tb-mark' + (marked ? ' on' : ''); markBtn.textContent = marked ? '✓ 已打卡' : '打卡';
      const list = el.querySelector('#tb-todos') as HTMLElement; list.innerHTML = '';
      const todos = store.todos[selected] || [];
      if (!todos.length) { const e = document.createElement('div'); e.className = 'tb-empty'; e.textContent = '当天暂无待办'; list.appendChild(e); }
      todos.forEach((td, idx) => {
        const row = document.createElement('div'); row.className = 'todo-item' + (td.done ? ' done' : '');
        const span = document.createElement('span'); span.textContent = td.text;
        span.onclick = () => { td.done = !td.done; save(); render(); };
        const del = document.createElement('button'); del.textContent = '×'; del.onclick = () => { todos.splice(idx, 1); save(); render(); };
        row.appendChild(span); row.appendChild(del); list.appendChild(row);
      });
      const totalMarks = Object.values(store.marks).filter(Boolean).length;
      (el.querySelector('#tb-stats') as HTMLElement).innerHTML = `<span>累计打卡 ${totalMarks} 天</span><span>当天待办 ${todos.filter(t => t.done).length}/${todos.length}</span>`;
    };
    el.querySelector('#tb-prev')!.addEventListener('click', () => { viewM--; if (viewM < 0) { viewM = 11; viewY--; } render(); });
    el.querySelector('#tb-next')!.addEventListener('click', () => { viewM++; if (viewM > 11) { viewM = 0; viewY++; } render(); });
    el.querySelector('#tb-mark')!.addEventListener('click', () => { store.marks[selected] = !store.marks[selected]; save(); render(); });
    const add = () => {
      const inp = el.querySelector('#tb-new') as HTMLInputElement; const v = inp.value.trim(); if (!v) return;
      (store.todos[selected] ||= []).push({ text: v, done: false }); inp.value = ''; save(); render();
    };
    el.querySelector('#tb-add')!.addEventListener('click', add);
    (el.querySelector('#tb-new') as HTMLInputElement).addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
    render();
  }
};
