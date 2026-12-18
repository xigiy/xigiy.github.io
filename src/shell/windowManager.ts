import type { Tool } from '../core/types';
import { bus, EVT } from '../core/bus';
import { isBuiltin, BUILTIN } from '../apps/registry';
import { store } from '../core/store';
import { icon } from '../core/icons';
import { animateWindowIn } from '../fx/anim';

export interface WinRec {
  id: number;
  el: HTMLElement;
  tool: Tool;
  minimized: boolean;
  mobile: boolean;
}

let layer: HTMLElement;
let zTop = 100;
let seq = 0;
const wins: WinRec[] = [];

export function initWindowManager() {
  layer = document.getElementById('window-layer')!;
}

export function openApp(tool: Tool) {
  store.recordClick(tool.name);
  bus.emit(EVT.TOAST, { msg: `启动 ${tool.name}` });

  const isMobile = window.innerWidth < 768;

  // 外链工具：用 iframe 应用窗口
  if (tool.status === 'external' && tool.url && tool.url !== '#') {
    createWindow(tool, (body) => {
      body.classList.add('no-pad');
      const frame = document.createElement('iframe');
      frame.className = 'iframe-app';
      frame.src = tool.url;
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-downloads');
      body.appendChild(frame);
    });
    return;
  }

  // 占位工具
  if (tool.status === 'placeholder' || tool.url === '#' && !isBuiltin(tool)) {
    createWindow(tool, (body) => {
      body.innerHTML = `<div class="tool-intro"><b>${tool.name}</b></div>
        <p style="opacity:.7">${tool.longDesc || tool.tagline}</p>
        <div class="fm-empty" style="padding:24px 0">该应用尚未完成<br><span style="font-size:.8rem">占位工具，暂不可用</span></div>`;
    });
    return;
  }

  // 内置工具
  if (isBuiltin(tool)) {
    createWindow(tool, (body) => {
      BUILTIN[tool.inlineType!](body, tool);
    });
    return;
  }

  // 兜底
  createWindow(tool, (body) => {
    body.innerHTML = `<div class="tool-intro"><b>${tool.name}</b> — ${tool.tagline}</div><p>${tool.longDesc}</p>`;
  });
}

function createWindow(tool: Tool, render: (body: HTMLElement) => void) {
  const id = ++seq;
  const isMobile = window.innerWidth < 768;
  const win = document.createElement('div');
  win.className = 'app-window' + (isMobile ? ' mobile-app' : '');
  win.dataset.id = String(id);
  win.style.zIndex = String(++zTop);

  const badgeColor = tool.color || '#3b82f6';

  if (isMobile) {
    // 手机：沉浸式全屏应用，顶部为 App 栏（返回 + 标题 + 关闭），无拖拽/缩放/红绿点
    win.innerHTML = `
      <div class="app-topbar">
        <button class="app-back" data-act="back" title="返回桌面">${icon('back')}</button>
        <span class="app-mark" style="background:${badgeColor}">${tool.mark.slice(0, 4)}</span>
        <span class="app-name">${tool.name}</span>
        <button class="app-close" data-act="close" title="关闭">${icon('close')}</button>
      </div>
      <div class="win-body"></div>`;
  } else {
    // 桌面：可拖动窗口
    const W = Math.min(720, window.innerWidth - 40);
    const H = Math.min(560, window.innerHeight - 70);
    const offset = (wins.length % 6) * 24;
    const left = Math.max(10, Math.min(window.innerWidth - W - 10, 100 + offset));
    const top = Math.max(10, Math.min(window.innerHeight - H - 10, 60 + offset));
    win.style.width = W + 'px';
    win.style.height = H + 'px';
    win.style.left = isNaN(left) ? '80px' : left + 'px';
    win.style.top = isNaN(top) ? '60px' : top + 'px';
    win.innerHTML = `
      <div class="win-titlebar">
        <div class="win-dots">
          <span class="win-dot close" data-act="close" title="关闭"></span>
          <span class="win-dot min" data-act="min" title="最小化"></span>
          <span class="win-dot max" data-act="max" title="最大化"></span>
        </div>
        <span class="win-title" style="background:${badgeColor};color:#fff;padding:2px 8px;border-radius:5px;font-size:.7rem">${tool.mark}</span>
        <span class="win-title">${tool.name}</span>
        <span class="win-badge">${tool.badge}</span>
      </div>
      <div class="win-body"></div>
      <div class="win-resize"></div>`;
  }

  const body = win.querySelector('.win-body') as HTMLElement;
  render(body);

  const rec: WinRec = { id, el: win, tool, minimized: false, mobile: isMobile };
  wins.push(rec);
  layer.appendChild(win);
  focusWin(rec);
  updateAppOpenState();
  if (!isMobile) animateWindowIn(win);

  // 事件
  win.querySelectorAll('[data-act]').forEach(btn => {
    (btn as HTMLElement).addEventListener('click', (e) => {
      e.stopPropagation();
      const act = (btn as HTMLElement).dataset.act;
      if (act === 'close' || act === 'back') closeWin(rec);
      else if (act === 'min') minimizeWin(rec);
      else if (act === 'max') win.classList.toggle('maximized');
    });
  });

  if (!isMobile) {
    makeDraggable(win, win.querySelector('.win-titlebar') as HTMLElement);
    makeResizable(win, win.querySelector('.win-resize') as HTMLElement);
  }
  win.addEventListener('pointerdown', () => focusWin(rec));
}

function focusWin(rec: WinRec) {
  rec.el.style.zIndex = String(++zTop);
  wins.forEach(w => w.el.style.boxShadow = '');
  rec.el.style.boxShadow = '0 22px 70px rgba(0,0,0,.35)';
}

function closeWin(rec: WinRec) {
  const idx = wins.indexOf(rec); if (idx >= 0) wins.splice(idx, 1);
  const dispose = (rec.el.querySelector('.win-body') as any)?.__dispose;
  if (dispose) dispose();
  rec.el.classList.add('closing');
  setTimeout(() => rec.el.remove(), 180);
  updateDock();
  updateAppOpenState();
}

/** 手机端有应用打开时隐藏系统顶栏，让 App 成为唯一顶部 */
function updateAppOpenState() {
  const anyOpen = wins.some(w => !w.minimized);
  document.body.classList.toggle('app-open', anyOpen);
}

function minimizeWin(rec: WinRec) {
  rec.minimized = true;
  rec.el.classList.add('minimized');
  updateDock();
  updateAppOpenState();
}

export function restoreWin(id: number) {
  const rec = wins.find(w => w.id === id);
  if (!rec) return;
  rec.minimized = false;
  rec.el.classList.remove('minimized');
  focusWin(rec);
  updateAppOpenState();
}

export function getOpenWins() { return wins.slice(); }

/** 取当前最顶层的可见窗口 */
export function topWindow(): WinRec | undefined {
  return wins.filter(w => !w.minimized).sort((a, b) => Number(b.el.style.zIndex) - Number(a.el.style.zIndex))[0];
}

/** 关闭最顶层窗口，返回是否关闭了窗口 */
export function closeTopWindow(): boolean {
  const top = topWindow();
  if (!top) return false;
  closeWin(top);
  return true;
}

/** 关闭指定窗口 */
export function closeWinById(id: number) {
  const rec = wins.find(w => w.id === id);
  if (rec) closeWin(rec);
}

/** 关闭全部窗口 */
export function closeAllWindows() {
  wins.slice().forEach(closeWin);
}

function updateDock() { bus.emit('dock-update'); }

function makeDraggable(win: HTMLElement, handle: HTMLElement) {
  let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
  handle.addEventListener('pointerdown', (e) => {
    if (win.classList.contains('maximized')) return;
    if ((e.target as HTMLElement).classList.contains('win-dot')) return;
    dragging = true; sx = e.clientX; sy = e.clientY;
    ox = parseFloat(win.style.left) || 0; oy = parseFloat(win.style.top) || 0;
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    win.style.left = Math.max(0, ox + e.clientX - sx) + 'px';
    win.style.top = Math.max(0, oy + e.clientY - sy) + 'px';
  });
  handle.addEventListener('pointerup', () => { dragging = false; });
}

function makeResizable(win: HTMLElement, handle: HTMLElement) {
  let resizing = false, sx = 0, sy = 0, ow = 0, oh = 0;
  handle.addEventListener('pointerdown', (e) => {
    resizing = true; sx = e.clientX; sy = e.clientY;
    ow = win.offsetWidth; oh = win.offsetHeight;
    handle.setPointerCapture(e.pointerId); e.stopPropagation();
  });
  handle.addEventListener('pointermove', (e) => {
    if (!resizing) return;
    win.style.width = Math.max(320, ow + e.clientX - sx) + 'px';
    win.style.height = Math.max(220, oh + e.clientY - sy) + 'px';
  });
  handle.addEventListener('pointerup', () => { resizing = false; });
}
