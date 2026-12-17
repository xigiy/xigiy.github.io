import { copyText, toast, ensureLib } from '../helpers';

type Mount = (el: HTMLElement) => void;

const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');

export const textTools: Record<string, Mount> = {
  sha256: (el) => {
    el.innerHTML = `
      <div class="tool-intro">使用 Web Crypto API 在浏览器本地计算 SHA-256。</div>
      <textarea class="inline-input" id="sha-in" placeholder="输入文本以计算 SHA-256..." style="height:90px;resize:vertical"></textarea>
      <button class="btn" id="sha-btn" style="width:100%">生成哈希</button>
      <div style="display:flex;gap:8px;margin-top:8px">
        <div class="inline-output" id="sha-out" style="flex:1">等待输入...</div>
        <button class="copy-btn" id="sha-copy" style="display:none">复制</button>
      </div>`;
    const out = el.querySelector('#sha-out') as HTMLElement;
    const copy = el.querySelector('#sha-copy') as HTMLButtonElement;
    (el.querySelector('#btn-sha-gen') as any);
    el.querySelector('#sha-btn')!.addEventListener('click', async () => {
      const text = (el.querySelector('#sha-input') as HTMLTextAreaElement)?.value ?? (el.querySelector('#sha-in') as HTMLTextAreaElement).value;
      if (!text) return;
      out.textContent = '计算中...';
      try {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        out.textContent = hex(buf); copy.style.display = 'inline-block';
      } catch { out.textContent = '当前环境不支持 Web Crypto。'; }
    });
    copy.addEventListener('click', () => copyText(out.textContent!));
  },

  regex: (el) => {
    el.innerHTML = `
      <div class="tool-intro">实时测试正则表达式并高亮匹配结果。</div>
      <input class="inline-input" id="rx-p" placeholder="输入正则表达式，如 \\d+" />
      <textarea class="inline-input" id="rx-t" placeholder="输入测试文本..." style="height:100px;resize:vertical"></textarea>
      <span class="regex-count" id="rx-c"></span>
      <div class="inline-output" id="rx-o" style="min-height:90px;overflow:auto;line-height:1.5"></div>`;
    const p = el.querySelector('#rx-p') as HTMLInputElement;
    const t = el.querySelector('#rx-t') as HTMLTextAreaElement;
    const c = el.querySelector('#rx-c') as HTMLElement;
    const o = el.querySelector('#rx-o') as HTMLElement;
    const run = () => {
      const pat = p.value; const txt = t.value;
      if (!pat) { c.textContent = ''; o.textContent = txt; return; }
      try {
        const re = new RegExp(pat, 'g');
        const matches = [...txt.matchAll(re)];
        c.textContent = `找到 ${matches.length} 处匹配`;
        let html = '', last = 0;
        matches.forEach(m => {
          html += txt.slice(last, m.index).replace(/</g, '&lt;');
          html += `<span style="background:#eab308;color:#000">${m[0].replace(/</g, '&lt;')}</span>`;
          last = m.index + m[0].length;
        });
        html += txt.slice(last).replace(/</g, '&lt;');
        o.innerHTML = html;
      } catch (e: any) { c.textContent = '语法错误: ' + e.message; o.textContent = txt; }
    };
    p.addEventListener('input', run); t.addEventListener('input', run);
  },

  json: (el) => {
    el.innerHTML = `
      <div class="tool-intro">美化、压缩并校验 JSON 格式，纯浏览器本地运行。</div>
      <textarea class="inline-input" id="js-in" placeholder="粘贴 JSON..." style="height:140px;resize:vertical"></textarea>
      <div class="inline-btn-row">
        <button class="btn btn-outline" id="js-pretty">格式化</button>
        <button class="btn btn-outline" id="js-min">压缩</button>
        <button class="btn" id="js-copy">复制结果</button>
      </div>
      <div class="inline-output" id="js-out" style="min-height:120px;white-space:pre-wrap"></div>`;
    const input = el.querySelector('#js-in') as HTMLTextAreaElement;
    const out = el.querySelector('#js-out') as HTMLElement;
    const fmt = (min: boolean) => {
      try { const obj = JSON.parse(input.value); out.textContent = min ? JSON.stringify(obj) : JSON.stringify(obj, null, 2); }
      catch (e: any) { out.textContent = '解析失败：' + e.message; }
    };
    el.querySelector('#js-pretty')!.addEventListener('click', () => fmt(false));
    el.querySelector('#js-min')!.addEventListener('click', () => fmt(true));
    el.querySelector('#js-copy')!.addEventListener('click', () => copyText(out.textContent!));
  },

  'html-preview': (el) => {
    el.innerHTML = `
      <div class="tool-intro">粘贴 HTML 代码实时预览，并捕获 console 输出。</div>
      <textarea class="inline-input" id="hp-in" style="height:100px;resize:vertical;font-family:monospace" placeholder="<h1>Hello</h1>">&lt;h1 style="color:#0ea5e9"&gt;Hello VoidWaveOS&lt;/h1&gt;</textarea>
      <div class="inline-btn-row"><button class="btn" id="hp-run">运行预览</button><button class="btn btn-outline" id="hp-fs">全屏预览</button></div>
      <iframe id="hp-frame" sandbox="allow-scripts" style="width:100%;height:220px;border:1px solid var(--line);background:#fff;border-radius:8px"></iframe>
      <div class="console-log" id="hp-log" style="margin-top:8px"></div>`;
    const frame = el.querySelector('#hp-frame') as HTMLIFrameElement;
    const log = el.querySelector('#hp-log') as HTMLElement;
    const run = () => {
      const code = (el.querySelector('#hp-in') as HTMLTextAreaElement).value;
      log.innerHTML = '';
      const doc = `<!doctype html><html><body>${code}<script>
        ['log','warn','error'].forEach(function(m){var o=console[m];console[m]=function(){parent.postMessage({lvl:m,msg:Array.from(arguments).join(' ')},'*');o.apply(console,arguments)}});
        window.onerror=function(e){parent.postMessage({lvl:'error',msg:e},'*')};
      <\/script></body></html>`;
      frame.srcdoc = doc;
    };
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.contentWindow || !e.data?.lvl) return;
      const d = document.createElement('div');
      d.className = 'log-' + e.data.lvl; d.textContent = '[' + e.data.lvl + '] ' + e.data.msg;
      log.appendChild(d); log.scrollTop = log.scrollHeight;
    };
    window.addEventListener('message', onMsg);
    el.querySelector('#hp-run')!.addEventListener('click', run);
    el.querySelector('#hp-fs')!.addEventListener('click', () => {
      frame.requestFullscreen?.();
    });
    run();
  },

  uuid: (el) => {
    el.innerHTML = `
      <div class="tool-intro">基于 Web Crypto API 生成本地密码学安全的唯一标识。</div>
      <div class="inline-btn-row"><button class="btn btn-outline" id="uu-v4">生成 UUID v4 ×5</button><button class="btn btn-outline" id="uu-short">生成短 ID ×5</button></div>
      <div style="display:flex;gap:8px"><div class="inline-output" id="uu-out" style="flex:1;height:100px;overflow:auto">等待生成...</div><button class="copy-btn" id="uu-copy" style="display:none">复制</button></div>`;
    const out = el.querySelector('#uu-out') as HTMLElement;
    const copy = el.querySelector('#uu-copy') as HTMLButtonElement;
    const genUUID = () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 3 | 8); return v.toString(16); });
    const set = (arr: string[]) => { out.textContent = arr.join('\n'); copy.style.display = 'inline-block'; };
    el.querySelector('#uu-v4')!.addEventListener('click', () => set(Array.from({ length: 5 }, genUUID)));
    el.querySelector('#uu-short')!.addEventListener('click', () => set(Array.from({ length: 5 }, () => Math.random().toString(36).slice(2, 10))));
    copy.addEventListener('click', () => copyText(out.textContent!));
  },

  'text-tools': (el) => {
    el.innerHTML = `
      <div class="tool-intro">Base64、URL 编码、大小写转换、字数统计的集合工具。</div>
      <textarea class="inline-input" id="tt-in" placeholder="输入文本..." style="height:90px;resize:vertical"></textarea>
      <div class="text-toolbar" id="tt-bar">
        <button class="btn btn-outline btn-sm" data-act="b64e">Base64 编码</button>
        <button class="btn btn-outline btn-sm" data-act="b64d">Base64 解码</button>
        <button class="btn btn-outline btn-sm" data-act="urle">URL 编码</button>
        <button class="btn btn-outline btn-sm" data-act="urld">URL 解码</button>
        <button class="btn btn-outline btn-sm" data-act="up">转大写</button>
        <button class="btn btn-outline btn-sm" data-act="low">转小写</button>
      </div>
      <textarea class="inline-input" id="tt-out" style="height:90px;resize:vertical" readonly></textarea>
      <div class="text-stats" id="tt-stats"></div>`;
    const input = el.querySelector('#tt-in') as HTMLTextAreaElement;
    const out = el.querySelector('#tt-out') as HTMLTextAreaElement;
    const stats = el.querySelector('#tt-stats') as HTMLElement;
    const updateStats = () => {
      const v = input.value;
      stats.innerHTML = `<span>字符 ${v.length}</span><span>单词 ${(v.match(/\S+/g) || []).length}</span><span>行数 ${v.split('\n').length}</span>`;
    };
    input.addEventListener('input', updateStats); updateStats();
    el.querySelector('#tt-bar')!.addEventListener('click', (e) => {
      const act = (e.target as HTMLElement).dataset.act; if (!act) return;
      const v = input.value;
      try {
        out.value = act === 'b64e' ? btoa(unescape(encodeURIComponent(v)))
          : act === 'b64d' ? decodeURIComponent(escape(atob(v)))
          : act === 'urle' ? encodeURIComponent(v)
          : act === 'urld' ? decodeURIComponent(v)
          : act === 'up' ? v.toUpperCase() : v.toLowerCase();
      } catch { out.value = '转换失败：输入格式不正确'; }
    });
  },

  'base-conv': (el) => {
    el.innerHTML = `
      <div class="tool-intro">支持 2 ~ 36 进制任意互转。</div>
      <input class="inline-input" id="bc-in" placeholder="输入数字" value="255" />
      <div class="inline-btn-row">
        <select class="inline-input" id="bc-from" style="width:auto;margin:0"><option value="10">源进制 10</option><option value="2">2</option><option value="8">8</option><option value="16">16</option></select>
        <select class="inline-input" id="bc-to" style="width:auto;margin:0"><option value="2">目标 2</option><option value="8">8</option><option value="10">10</option><option value="16" selected>16</option><option value="36">36</option></select>
      </div>
      <div class="inline-output" id="bc-out">ff</div>`;
    const input = el.querySelector('#bc-in') as HTMLInputElement;
    const from = el.querySelector('#bc-from') as HTMLSelectElement;
    const to = el.querySelector('#bc-to') as HTMLSelectElement;
    const out = el.querySelector('#bc-out') as HTMLElement;
    const run = () => {
      try { const n = parseInt(input.value, parseInt(from.value)); out.textContent = Number.isNaN(n) ? '无效输入' : n.toString(parseInt(to.value)); }
      catch { out.textContent = '无效输入'; }
    };
    [input, from, to].forEach(x => x.addEventListener('input', run)); run();
  },

  timestamp: (el) => {
    el.innerHTML = `
      <div class="tool-intro">Unix 时间戳与日期互转（秒 / 毫秒）。</div>
      <input class="inline-input" id="ts-in" placeholder="输入时间戳或日期" />
      <div class="inline-btn-row"><button class="btn btn-outline" id="ts-now">当前时间</button></div>
      <div class="inline-output" id="ts-out">等待输入...</div>`;
    const input = el.querySelector('#ts-in') as HTMLInputElement;
    const out = el.querySelector('#ts-out') as HTMLElement;
    const run = () => {
      const v = input.value.trim(); if (!v) return;
      if (/^\d+$/.test(v)) { let n = parseInt(v); if (v.length <= 10) n *= 1000; const d = new Date(n); out.textContent = `${d.toLocaleString('zh-CN')}\nISO: ${d.toISOString()}`; }
      else { const d = new Date(v); out.textContent = isNaN(d.getTime()) ? '无效日期' : `${d.getTime()}\n秒: ${Math.floor(d.getTime() / 1000)}`; }
    };
    input.addEventListener('input', run);
    el.querySelector('#ts-now')!.addEventListener('click', () => { input.value = String(Date.now()); run(); });
  },

  password: (el) => {
    el.innerHTML = `
      <div class="tool-intro">基于 crypto.getRandomValues 本地生成强密码。</div>
      <div class="inline-btn-row">
        <label style="font-size:.8rem;display:flex;gap:6px;align-items:center">长度 <input type="number" id="pw-len" value="16" min="4" max="64" style="width:64px;padding:6px;border:1px solid var(--line);background:var(--bg)"></label>
        <label style="font-size:.8rem"><input type="checkbox" id="pw-sym" checked> 符号</label>
        <label style="font-size:.8rem"><input type="checkbox" id="pw-num" checked> 数字</label>
      </div>
      <button class="btn" id="pw-gen" style="width:100%">生成密码</button>
      <div style="display:flex;gap:8px;margin-top:8px"><div class="inline-output" id="pw-out" style="flex:1">点击生成</div><button class="copy-btn" id="pw-copy" style="display:none">复制</button></div>`;
    const out = el.querySelector('#pw-out') as HTMLElement;
    const copy = el.querySelector('#pw-copy') as HTMLButtonElement;
    el.querySelector('#pw-gen')!.addEventListener('click', () => {
      const len = parseInt((el.querySelector('#pw-len') as HTMLInputElement).value) || 16;
      let chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
      if ((el.querySelector('#pw-num') as HTMLInputElement).checked) chars += '0123456789';
      if ((el.querySelector('#pw-sym') as HTMLInputElement).checked) chars += '!@#$%^&*()-_=+[]{}?';
      const arr = new Uint32Array(len); crypto.getRandomValues(arr);
      out.textContent = Array.from(arr, n => chars[n % chars.length]).join('');
      copy.style.display = 'inline-block';
    });
    copy.addEventListener('click', () => copyText(out.textContent!));
  },

  'color-conv': (el) => {
    el.innerHTML = `
      <div class="tool-intro">HEX / RGB / HSL 互转并实时预览。</div>
      <input class="inline-input" id="cl-in" placeholder="#0ea5e9 或 rgb(14,165,233)" value="#0ea5e9" />
      <div id="cl-swatch" style="height:70px;border:1px solid var(--line);border-radius:8px;margin-bottom:10px"></div>
      <div class="inline-output" id="cl-out"></div>`;
    const input = el.querySelector('#cl-in') as HTMLInputElement;
    const swatch = el.querySelector('#cl-swatch') as HTMLElement;
    const out = el.querySelector('#cl-out') as HTMLElement;
    const run = () => {
      const v = input.value.trim();
      let r = 0, g = 0, b = 0, ok = false;
      if (/^#?[0-9a-f]{6}$/i.test(v)) { const h = v.replace('#', ''); r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16); ok = true; }
      else { const m = v.match(/(\d+)[,\s]+(\d+)[,\s]+(\d+)/); if (m) { r = +m[1]; g = +m[2]; b = +m[3]; ok = true; } }
      if (!ok) { out.textContent = '无效颜色'; return; }
      const hexv = '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
      const [h, s, l] = rgbToHsl(r, g, b);
      swatch.style.background = hexv;
      out.textContent = `HEX: ${hexv}\nRGB: rgb(${r}, ${g}, ${b})\nHSL: hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
    };
    input.addEventListener('input', run); run();
    function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
      r /= 255; g /= 255; b /= 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
      let h = 0, s = 0;
      if (max !== min) { const d = max - min; s = l > .5 ? d / (2 - max - min) : d / (max + min);
        h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
      return [h * 360, s, l];
    }
  },

  'unit-conv': (el) => {
    el.innerHTML = `
      <div class="tool-intro">长度、重量与温度单位实时互转。</div>
      <input class="inline-input" id="un-in" type="number" value="1" />
      <div class="inline-btn-row">
        <select class="inline-input" id="un-from" style="width:auto;margin:0"><option>m</option><option>km</option><option>mi</option><option>ft</option><option>kg</option><option>lb</option><option>°C</option><option>°F</option></select>
        <span style="align-self:center">→</span>
        <select class="inline-input" id="un-to" style="width:auto;margin:0"><option>ft</option><option>m</option><option>km</option><option>mi</option><option>lb</option><option>kg</option><option>°F</option><option>°C</option></select>
      </div>
      <div class="inline-output" id="un-out"></div>`;
    const input = el.querySelector('#un-in') as HTMLInputElement;
    const from = el.querySelector('#un-from') as HTMLSelectElement;
    const to = el.querySelector('#un-to') as HTMLSelectElement;
    const out = el.querySelector('#un-out') as HTMLElement;
    const toM: Record<string, number> = { m: 1, km: 1000, mi: 1609.344, ft: 0.3048 };
    const toKg: Record<string, number> = { kg: 1, lb: 0.453592 };
    const run = () => {
      const v = parseFloat(input.value) || 0; const f = from.value, t = to.value; let res: number;
      if (f in toM && t in toM) res = v * toM[f] / toM[t];
      else if (f in toKg && t in toKg) res = v * toKg[f] / toKg[t];
      else if (['°C', '°F'].includes(f) && ['°C', '°F'].includes(t)) {
        const c = f === '°F' ? (v - 32) * 5 / 9 : v;
        res = t === '°F' ? c * 9 / 5 + 32 : c;
      } else { out.textContent = '不支持此类跨类型换算'; return; }
      out.textContent = `${v} ${f} = ${res.toFixed(4).replace(/\.?0+$/, '')} ${t}`;
    };
    [input, from, to].forEach(x => x.addEventListener('input', run)); run();
  },

  'rmb-upper': (el) => {
    el.innerHTML = `
      <div class="tool-intro">金额转财务大写，适用于发票合同。</div>
      <input class="inline-input" id="rm-in" type="number" placeholder="输入金额" value="1234.56" />
      <div class="inline-output" id="rm-out"></div>`;
    const input = el.querySelector('#rm-in') as HTMLInputElement;
    const out = el.querySelector('#rm-out') as HTMLElement;
    const run = () => { const v = parseFloat(input.value); out.textContent = isNaN(v) ? '请输入金额' : numToUpper(v); };
    input.addEventListener('input', run); run();
    function numToUpper(n: number): string {
      const digits = '零壹贰叁肆伍陆柒捌玖'; const units = ['', '拾', '佰', '仟']; const bigs = ['', '万', '亿', '兆'];
      const neg = n < 0; n = Math.abs(n);
      const [intStr, decStr] = n.toFixed(2).split('.');
      let intPart = '';
      const groups: string[] = [];
      for (let i = intStr.length; i > 0; i -= 4) groups.unshift(intStr.slice(Math.max(0, i - 4), i));
      groups.forEach((g, gi) => {
        let seg = ''; let zero = false;
        for (let i = 0; i < g.length; i++) {
          const d = +g[i]; const u = units[g.length - 1 - i];
          if (d === 0) { zero = true; }
          else { if (zero && seg) seg += '零'; seg += digits[d] + u; zero = false; }
        }
        if (seg) intPart += seg + bigs[groups.length - 1 - gi];
        else if (intPart && !intPart.endsWith('零')) intPart += '零';
      });
      intPart = intPart.replace(/零+$/, '') || '零';
      let decPart = '';
      if (+decStr[0]) decPart += digits[+decStr[0]] + '角';
      if (+decStr[1]) decPart += digits[+decStr[1]] + '分';
      return (neg ? '负' : '') + intPart + '元' + (decPart || '整');
    }
  },

  'rand-num': (el) => {
    el.innerHTML = `
      <div class="tool-intro">自定义范围与个数，支持去重。</div>
      <div class="inline-btn-row">
        <input class="inline-input" id="rn-min" type="number" value="1" placeholder="最小" style="width:90px;margin:0" />
        <input class="inline-input" id="rn-max" type="number" value="100" placeholder="最大" style="width:90px;margin:0" />
        <input class="inline-input" id="rn-cnt" type="number" value="5" placeholder="个数" style="width:80px;margin:0" />
        <label style="font-size:.8rem"><input type="checkbox" id="rn-uniq" checked> 去重</label>
      </div>
      <button class="btn" id="rn-gen" style="width:100%">生成随机数</button>
      <div class="inline-output" id="rn-out" style="margin-top:8px"></div>`;
    el.querySelector('#rn-gen')!.addEventListener('click', () => {
      const min = parseInt((el.querySelector('#rn-min') as HTMLInputElement).value);
      const max = parseInt((el.querySelector('#rn-max') as HTMLInputElement).value);
      const cnt = parseInt((el.querySelector('#rn-cnt') as HTMLInputElement).value) || 5;
      const uniq = (el.querySelector('#rn-uniq') as HTMLInputElement).checked;
      const out = el.querySelector('#rn-out') as HTMLElement;
      if (isNaN(min) || isNaN(max) || max < min) { out.textContent = '范围无效'; return; }
      const res: number[] = [];
      if (uniq && cnt > max - min + 1) { out.textContent = '去重数量超过范围容量'; return; }
      while (res.length < Math.min(cnt, uniq ? max - min + 1 : cnt)) {
        const n = Math.floor(Math.random() * (max - min + 1)) + min;
        if (!uniq || !res.includes(n)) res.push(n);
      }
      out.textContent = res.join(', ');
    });
  }
};
