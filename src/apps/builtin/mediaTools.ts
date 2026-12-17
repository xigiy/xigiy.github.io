import { copyText, downloadBlob, ensureLib, toast } from '../helpers';

type Mount = (el: HTMLElement) => void;

/** 通用图片选择器：返回 Promise<File> */
function pickImage(): Promise<File | null> {
  return new Promise(resolve => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = () => resolve(inp.files?.[0] || null);
    inp.click();
  });
}
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
function canvasBlob(canvas: HTMLCanvasElement, mime = 'image/png'): Promise<Blob> {
  return new Promise(res => canvas.toBlob(b => res(b!), mime));
}

export const mediaTools: Record<string, Mount> = {
  qrcode: (el) => {
    el.innerHTML = `
      <div class="tool-intro">生成标准二维码、太阳码风格与条形码（依赖 CDN 库）。</div>
      <textarea class="inline-input" id="qr-in" placeholder="输入文本或链接..." style="height:70px;resize:vertical"></textarea>
      <div class="inline-btn-row">
        <button class="btn btn-outline" id="qr-std">二维码</button>
        <button class="btn btn-outline" id="qr-solar">太阳码</button>
        <button class="btn btn-outline" id="qr-bar">条形码</button>
      </div>
      <div id="qr-box" style="display:flex;justify-content:center;margin:14px 0"></div>
      <canvas id="qr-bc" style="max-width:100%"></canvas>`;
    const render = async (solar: boolean) => {
      const text = (el.querySelector('#qr-in') as HTMLTextAreaElement).value.trim();
      if (!text) return toast('请先输入内容', 'error');
      try { await ensureLib('QRCode'); } catch { return toast('二维码库加载失败', 'error'); }
      const box = el.querySelector('#qr-box') as HTMLElement;
      box.innerHTML = '';
      const w = document.createElement('div');
      if (solar) w.style.background = '#f0f0ff';
      box.appendChild(w);
      try {
        new (window as any).QRCode(w, { text, width: 200, height: 200, colorDark: solar ? '#4f46e5' : '#000', colorLight: '#fff', correctLevel: (window as any).QRCode.CorrectLevel.H });
      } catch { toast('生成失败', 'error'); }
    };
    el.querySelector('#qr-std')!.addEventListener('click', () => render(false));
    el.querySelector('#qr-solar')!.addEventListener('click', () => render(true));
    el.querySelector('#qr-bar')!.addEventListener('click', async () => {
      const text = (el.querySelector('#qr-in') as HTMLTextAreaElement).value.trim();
      if (!text) return toast('请先输入内容', 'error');
      try { await ensureLib('JsBarcode'); } catch { return toast('条码库加载失败', 'error'); }
      try { (window as any).JsBarcode(el.querySelector('#qr-bc'), text, { format: 'CODE128', width: 2, height: 90, displayValue: true }); }
      catch { toast('生成失败，请检查内容', 'error'); }
    });
  },

  'image-compress': (el) => {
    el.innerHTML = `
      <div class="tool-intro">纯本地 Canvas 图片压缩，不上传任何数据。</div>
      <div class="drop-zone" id="ic-drop">点击或拖拽图片到此处</div>
      <div class="inline-btn-row"><label style="font-size:.8rem">质量 <input type="range" id="ic-q" min="0.1" max="1" step="0.05" value="0.7"></label><span id="ic-pct">70%</span></div>
      <div class="img-compare" id="ic-cmp" style="display:none"><div>原图<span id="ic-o"></span></div><div>压缩后<span id="ic-n"></span></div></div>
      <button class="btn" id="ic-dl" style="width:100%;margin-top:10px;display:none">下载压缩图</button>`;
    let blob: Blob | null = null;
    const q = el.querySelector('#ic-q') as HTMLInputElement;
    q.addEventListener('input', () => (el.querySelector('#ic-pct') as HTMLElement).textContent = Math.round(+q.value * 100) + '%');
    const handle = async (file: File | null | undefined) => {
      if (!file) return;
      const img = await loadImage(file);
      const canvas = document.createElement('canvas');
      canvas.width = img.width; canvas.height = img.height;
      const ctx = canvas.getContext('2d')!; ctx.drawImage(img, 0, 0);
      blob = await canvasBlob(canvas, 'image/jpeg');
      // 用当前质量再压一次
      const recompress = async () => {
        const b = await canvasBlob(canvas, 'image/jpeg');
        // 以 dataURL 方式按质量压缩
        const dataUrl = canvas.toDataURL('image/jpeg', +q.value);
        const arr = await (await fetch(dataUrl)).blob();
        blob = arr;
        (el.querySelector('#ic-n') as HTMLElement).textContent = ` (${(arr.size / 1024).toFixed(0)} KB)`;
        return b;
      };
      await recompress();
      (el.querySelector('#ic-o') as HTMLElement).textContent = ` (${(file.size / 1024).toFixed(0)} KB)`;
      const cmp = el.querySelector('#ic-cmp') as HTMLElement; cmp.style.display = 'flex';
      (el.querySelector('#ic-dl') as HTMLButtonElement).style.display = 'block';
    };
    q.addEventListener('change', async () => { if (blob) { /* 重新压缩由下次选择触发，简单起见提示 */ } });
    const drop = el.querySelector('#ic-drop') as HTMLElement;
    drop.addEventListener('click', async () => handle(await pickImage()));
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('dragover'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('dragover'));
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('dragover'); handle(e.dataTransfer?.files[0]); });
    el.querySelector('#ic-dl')!.addEventListener('click', () => { if (blob) downloadBlob(blob, 'compressed.jpg'); });
  },

  grid9: (el) => {
    el.innerHTML = `
      <div class="tool-intro">一键将图片切为 9 块，适配社交媒体九宫格。</div>
      <div class="drop-zone" id="g9-drop">点击或拖拽图片到此处</div>
      <div class="grid-9" id="g9-grid"></div>
      <button class="btn" id="g9-dl" style="width:100%;margin-top:10px;display:none">下载全部 9 张</button>`;
    const slices: HTMLCanvasElement[] = [];
    const handle = async (file: File | null | undefined) => {
      if (!file) return;
      const img = await loadImage(file);
      const size = Math.min(img.width, img.height);
      const sx = (img.width - size) / 2, sy = (img.height - size) / 2;
      const cell = size / 3;
      const grid = el.querySelector('#g9-grid') as HTMLElement; grid.innerHTML = ''; slices.length = 0;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const cv = document.createElement('canvas'); cv.width = cell; cv.height = cell;
        cv.getContext('2d')!.drawImage(img, sx + c * cell, sy + r * cell, cell, cell, 0, 0, cell, cell);
        slices.push(cv);
        const prev = document.createElement('img'); prev.src = cv.toDataURL(); grid.appendChild(prev);
      }
      (el.querySelector('#g9-dl') as HTMLButtonElement).style.display = 'block';
    };
    const drop = el.querySelector('#g9-drop') as HTMLElement;
    drop.addEventListener('click', async () => handle(await pickImage()));
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('dragover'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('dragover'));
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('dragover'); handle(e.dataTransfer?.files[0]); });
    el.querySelector('#g9-dl')!.addEventListener('click', async () => {
      for (let i = 0; i < slices.length; i++) downloadBlob(await canvasBlob(slices[i]), `tile_${i + 1}.png`);
    });
  },

  'image-stitch': (el) => {
    el.innerHTML = `
      <div class="tool-intro">将两张图片横向或纵向拼接。</div>
      <div class="inline-btn-row">
        <button class="btn btn-outline" id="is-a">选择图片 A</button><span id="is-an">未选择</span>
        <button class="btn btn-outline" id="is-b">选择图片 B</button><span id="is-bn">未选择</span>
      </div>
      <div class="inline-btn-row">
        <button class="btn" id="is-h">横向拼接</button><button class="btn" id="is-v">纵向拼接</button>
      </div>
      <div id="is-prev"></div>`;
    let a: HTMLImageElement | null = null, b: HTMLImageElement | null = null;
    const pick = async (which: 'a' | 'b') => {
      const f = await pickImage(); if (!f) return;
      const img = await loadImage(f);
      if (which === 'a') { a = img; (el.querySelector('#is-an') as HTMLElement).textContent = `${img.width}×${img.height}`; }
      else { b = img; (el.querySelector('#is-bn') as HTMLElement).textContent = `${img.width}×${img.height}`; }
    };
    el.querySelector('#is-a')!.addEventListener('click', () => pick('a'));
    el.querySelector('#is-b')!.addEventListener('click', () => pick('b'));
    const stitch = async (horizontal: boolean) => {
      if (!a || !b) return toast('请先选择两张图片', 'error');
      const cv = document.createElement('canvas');
      if (horizontal) { cv.width = a.width + b.width; cv.height = Math.max(a.height, b.height); }
      else { cv.width = Math.max(a.width, b.width); cv.height = a.height + b.height; }
      const ctx = cv.getContext('2d')!;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(a, 0, 0);
      ctx.drawImage(b, horizontal ? a.width : 0, horizontal ? 0 : a.height);
      const prev = el.querySelector('#is-prev') as HTMLElement; prev.innerHTML = '';
      const img = document.createElement('img'); img.src = cv.toDataURL(); img.style.cssText = 'max-width:100%;border:1px solid var(--line);margin-top:10px'; prev.appendChild(img);
      const dl = document.createElement('button'); dl.className = 'btn'; dl.textContent = '下载拼接图'; dl.style.cssText = 'width:100%;margin-top:8px';
      dl.onclick = () => downloadBlob(canvasBlobSync(cv), 'stitched.png'); prev.appendChild(dl);
    };
    el.querySelector('#is-h')!.addEventListener('click', () => stitch(true));
    el.querySelector('#is-v')!.addEventListener('click', () => stitch(false));
    function canvasBlobSync(canvas: HTMLCanvasElement): Blob {
      const bin = atob(canvas.toDataURL().split(',')[1]); const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new Blob([arr], { type: 'image/png' });
    }
  },

  exif: (el) => {
    el.innerHTML = `
      <div class="tool-intro">用 Canvas 重绘剥离图片 EXIF（GPS、设备）元数据。</div>
      <div class="drop-zone" id="ex-drop">点击或拖拽图片到此处</div>
      <div id="ex-prev"></div>
      <button class="btn" id="ex-dl" style="width:100%;margin-top:10px;display:none">清洗并下载</button>`;
    let blob: Blob | null = null;
    const handle = async (file: File | null | undefined) => {
      if (!file) return;
      const img = await loadImage(file);
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
      cv.getContext('2d')!.drawImage(img, 0, 0);
      blob = await canvasBlob(cv, 'image/jpeg');
      const prev = el.querySelector('#ex-prev') as HTMLElement; prev.innerHTML = '';
      const p = document.createElement('img'); p.src = cv.toDataURL(); p.style.cssText = 'max-width:100%;border:1px solid var(--line);margin-top:10px'; prev.appendChild(p);
      (el.querySelector('#ex-dl') as HTMLButtonElement).style.display = 'block';
      toast('已重绘图片，元数据已剥离');
    };
    const drop = el.querySelector('#ex-drop') as HTMLElement;
    drop.addEventListener('click', async () => handle(await pickImage()));
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('dragover'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('dragover'));
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('dragover'); handle(e.dataTransfer?.files[0]); });
    el.querySelector('#ex-dl')!.addEventListener('click', () => { if (blob) downloadBlob(blob, 'cleaned.jpg'); });
  },

  danmaku: (el) => {
    el.innerHTML = `
      <div class="tool-intro">全屏滚动显示自定义文字，演唱会、接机必备。</div>
      <input class="inline-input" id="dm-in" placeholder="输入要滚动的文字" value="HELLO VOIDWAVE" />
      <button class="btn" id="dm-go" style="width:100%">全屏弹幕</button>`;
    el.querySelector('#dm-go')!.addEventListener('click', () => {
      const text = (el.querySelector('#dm-in') as HTMLInputElement).value || 'HELLO';
      const ov = document.createElement('div');
      ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000;display:flex;align-items:center;overflow:hidden';
      const t = document.createElement('div');
      t.textContent = text; t.style.cssText = `white-space:nowrap;font-size:10vh;font-weight:bold;color:#fff;padding-left:100%;animation:dm 8s linear infinite`;
      ov.appendChild(t);
      const style = document.createElement('style'); style.textContent = '@keyframes dm{from{transform:translateX(0)}to{transform:translateX(-100%)}}';
      ov.appendChild(style);
      const close = document.createElement('button'); close.textContent = '×'; close.style.cssText = 'position:absolute;top:20px;right:20px;background:rgba(255,255,255,.2);color:#fff;border:none;border-radius:50%;width:44px;height:44px;font-size:1.5rem;cursor:pointer';
      close.onclick = () => ov.remove(); ov.appendChild(close);
      document.body.appendChild(ov);
    });
  }
};
