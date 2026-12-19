import type { Tool } from '../core/types';
import { TOOLS, CATEGORIES } from '../data/tools';
import { store } from '../core/store';
import { bus, EVT } from '../core/bus';
import { icon, toolGlyph, categoryGlyph } from '../core/icons';
import {
  loadWorkspace, saveWorkspace, uid, customAppToTool,
  type Workspace, type WorkspaceFolder
} from '../core/workspace';
import { SYSTEM_APPS } from '../apps/registry';
import { animateEntrance } from '../fx/anim';
import { refreshWeather, weatherDesc, type WeatherData } from '../core/weather';

/**
 * 手机版系统 Shell —— 与桌面版完全独立的设计语言与布局。
 * 逻辑：Ubuntu Touch（桌面少量内容 + 底部上滑抽屉）
 * 风格：类原生 Android + 微软桌面（Win11 Fluent 圆角/亚克力/居中 Dock）
 * 首屏：只有文件夹 + Dock；全部应用在抽屉里。
 * 文件夹：iOS 式长按合并（拖一个图标叠到另一个图标上成文件夹）。
 */

let root: HTMLElement;
let drawerEl: HTMLElement;
let folderViewEl: HTMLElement;
let homeEl: HTMLElement;
let dockEl: HTMLElement;
let currentFolderId: string | null = null;
let lastWeather: WeatherData | null = null;

const DOCK_TOOLS: Tool[] = [
  SYSTEM_APPS[1], // 文件管理器
  SYSTEM_APPS[0], // 设置
  SYSTEM_APPS[2]  // 工作区
];

export function initMobile(mount: HTMLElement) {
  root = mount;
  root.innerHTML = `
    <div class="m-wallpaper"></div>
    <div class="m-statusbar" id="m-statusbar">
      <span class="m-sb-time" id="m-sb-time">00:00</span>
      <span class="m-sb-brand">VoidWaveOS</span>
      <span class="m-sb-right"><i class="m-sb-dot"></i> ONLINE</span>
    </div>
    <div class="m-home" id="m-home"></div>
    <div class="m-drawer-handle" id="m-drawer-handle">${icon('arrowUp')} <span>所有应用</span> ${icon('arrowUp')}</div>
    <div class="m-dock" id="m-dock"></div>
    <div class="m-drawer" id="m-drawer">
      <div class="md-grab"></div>
      <div class="md-head"><div class="md-search">${icon('search')}<input id="md-q" placeholder="搜索应用..." /></div></div>
      <div class="md-main">
        <div class="md-body" id="md-body"></div>
        <div class="md-index" id="md-index"></div>
      </div>
    </div>
    <div class="m-folderview" id="m-folderview"></div>
    <div id="window-layer"></div>`;

  homeEl = root.querySelector('#m-home')!;
  dockEl = root.querySelector('#m-dock')!;
  drawerEl = root.querySelector('#m-drawer')!;
  folderViewEl = root.querySelector('#m-folderview')!;

  startClock();
  renderHome();
  renderDock();
  bindDrawer();
  bus.on('workspace-changed', () => { if (!currentFolderId) renderHome(); renderDrawerContent(); });
  bus.on(EVT.OPEN_APP, () => { if (drawerEl.classList.contains('open')) closeDrawer(); });
  bus.on(EVT.WEATHER, (d: WeatherData | null) => renderWeather(d));
  // 拉取天气（用户未配置时显示占位），并定时刷新
  refreshWeather();
  setInterval(() => refreshWeather(), 10 * 60 * 1000);
}

/** 渲染真实天气到首页组件 */
function renderWeather(d: WeatherData | null) {
  lastWeather = d;
  const el = document.querySelector('.mw-weather') as HTMLElement | null;
  if (!el) return;
  if (d) {
    el.innerHTML = `${icon('sun')} <b>${d.temp}°</b>`;
    el.title = `${d.city || ''} ${d.desc || ''} · ${new Date(d.updated).toLocaleTimeString('zh-CN')}`.trim();
  } else {
    el.innerHTML = `${icon('sun')} <b>--°</b>`;
    el.title = '未配置天气 API，请在设置中填写';
  }
}

function startClock() {
  const tick = () => {
    const el = document.getElementById('m-sb-time'); if (!el) return;
    el.textContent = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  };
  tick(); setInterval(tick, 1000);
}

/** 收集所有可打开应用（内置 + 系统 + 自定义） */
function allApps(ws: Workspace): Tool[] {
  const customs = ws.customApps.map(customAppToTool);
  return [...TOOLS, ...SYSTEM_APPS, ...customs];
}

/** 分类文件夹（内置分类，虚拟文件夹） */
function categoryFolders(): { id: string; name: string; color: string; tools: Tool[] }[] {
  const map: Record<string, string> = {
    '通用工具': '#5b8def', '原创外链': '#9b7bea', 'v/s': '#5b6472', 'LXH': '#8fb85a', '中V': '#4bb6e0', 'MC': '#9a8a72'
  };
  return CATEGORIES.map(cat => ({
    id: 'cat:' + cat,
    name: cat,
    color: map[cat] || '#64748b',
    tools: TOOLS.filter(t => t.category === cat && !wsHidden(t.name))
  }));
}

function wsHidden(name: string): boolean {
  return loadWorkspace().hidden.includes(name);
}

/** 自定义文件夹及其中的工具 */
function customFolders(ws: Workspace): { id: string; name: string; color: string; tools: Tool[] }[] {
  const apps = allApps(ws);
  return ws.folders.map(f => ({
    id: f.id, name: f.name, color: f.color,
    tools: apps.filter(t => {
      if ((t as any).custom) return (t as any).custom === f.id;
      return ws.assignments[t.name] === f.id;
    })
  }));
}

/** 首屏：只有文件夹 + 顶部小提示 */
function renderHome() {
  const ws = loadWorkspace();
  const folders = [...categoryFolders(), ...customFolders(ws)];
  homeEl.innerHTML = `
    <div class="m-widget">
      <div class="mw-top">
        <span class="m-hero-time" id="m-hero-time">00:00</span>
        <span class="mw-weather">${icon('sun')} <b>19°</b></span>
      </div>
      <div class="m-hero-date" id="m-hero-date"></div>
    </div>
    <div class="m-searchbar" id="m-searchbar">${icon('search')}<span>搜索应用、文件与设置</span>${icon('mic')}</div>
    <div class="m-section-label">文件夹 / Folders</div>
    <div class="m-folder-grid" id="m-folder-grid"></div>`;
  const grid = homeEl.querySelector('#m-folder-grid')!;
  folders.forEach(f => grid.appendChild(makeFolderTile(f)));
  animateEntrance(homeEl.querySelectorAll('.m-folder-tile'));
  // 主屏搜索栏 → 打开抽屉
  homeEl.querySelector('#m-searchbar')!.addEventListener('click', () => openDrawer());
  const tick = () => {
    const t = document.getElementById('m-hero-time'), d = document.getElementById('m-hero-date');
    if (!t) return;
    const now = new Date();
    t.textContent = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
    d!.textContent = now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
  };
  tick(); setInterval(() => { if (document.getElementById('m-hero-time')) tick(); }, 1000);
  // 首页重建后恢复已拉取的天气
  if (lastWeather) renderWeather(lastWeather);
}

function makeFolderTile(f: { id: string; name: string; color: string; tools: Tool[] }): HTMLElement {
  const el = document.createElement('div');
  el.className = 'm-folder-tile';
  el.dataset.folderId = f.id;
  el.dataset.folderName = f.name;
  el.innerHTML = `
    <div class="m-folder-ico" style="--fc:${f.color}">${icon('folder')}<span class="m-folder-count">${f.tools.length}</span></div>
    <span class="m-folder-name">${f.name}</span>`;
  el.addEventListener('click', () => openFolder(f.id));
  el.title = `${f.name} · ${f.tools.length} 个应用（长按拖动可整理）`;
  return el;
}

/** 底部居中 Dock（Win11 风格） */
function renderDock() {
  dockEl.innerHTML = '';
  DOCK_TOOLS.forEach(t => {
    const b = document.createElement('button');
    b.className = 'm-dock-item';
    b.title = t.name;
    b.innerHTML = `<span class="m-dock-ico" style="--ico:${t.color || '#64748b'}">${toolGlyph(t.inlineType, t.mark)}</span>` +
      `<span class="running-dot" style="display:none"></span>`;
    b.addEventListener('click', () => bus.emit(EVT.OPEN_APP, t));
    dockEl.appendChild(b);
  });
  // 抽屉按钮（Win11 开始键）
  const start = document.createElement('button');
  start.className = 'm-dock-item m-dock-start';
  start.title = '所有应用';
  start.innerHTML = `<span class="m-dock-ico" style="--ico:#111827">${icon('grid')}</span>`;
  start.addEventListener('click', () => openDrawer());
  dockEl.appendChild(start);
}

/** 抽屉交互：底部上滑 + 点击 handle */
function bindDrawer() {
  root.querySelector('#m-drawer-handle')!.addEventListener('click', () => openDrawer());
  drawerEl.querySelector('.md-grab')!.addEventListener('click', () => closeDrawer());
  const q = drawerEl.querySelector('#md-q') as HTMLInputElement;
  q.addEventListener('input', () => renderDrawerContent(q.value));
  // 上滑手势：在首屏空白处从下往上滑打开抽屉
  let sy = 0, sx = 0, tracking = false;
  homeEl.addEventListener('touchstart', (e) => {
    if ((e.target as HTMLElement).closest('.m-folder-tile')) return;
    sy = e.touches[0].clientY; sx = e.touches[0].clientX; tracking = true;
  }, { passive: true });
  homeEl.addEventListener('touchend', (e) => {
    if (!tracking) return; tracking = false;
    const dy = e.changedTouches[0].clientY - sy;
    const dx = e.changedTouches[0].clientX - sx;
    if (dy < -70 && Math.abs(dx) < 90) openDrawer();
  }, { passive: true });
  // 桌面上用滚轮向下也能打开（预览用）
  homeEl.addEventListener('wheel', (e) => { if (e.deltaY > 40) openDrawer(); }, { passive: true });
}

function openDrawer() {
  drawerEl.classList.add('open');
  const q = drawerEl.querySelector('#md-q') as HTMLInputElement;
  q.value = ''; renderDrawerContent('');
  setTimeout(() => q.focus(), 250);
}
function closeDrawer() { drawerEl.classList.remove('open'); }

/** 抽屉内容：全部应用按首字母分组 + A-Z 索引（Microsoft Launcher 风格），支持长按合并 */
function renderDrawerContent(query = '') {
  const ws = loadWorkspace();
  const body = drawerEl.querySelector('#md-body') as HTMLElement;
  let apps = allApps(ws);
  if (query.trim()) {
    const q = query.trim().toLowerCase();
    apps = apps.filter(t => t.name.toLowerCase().includes(q) || (t.tagline || '').toLowerCase().includes(q));
  }

  // 首字母分组（中文名用「星」组，英文按首字母）
  const groups = new Map<string, Tool[]>();
  apps.forEach(t => {
    const ch = Array.from(t.name)[0] || '#';
    const key = /[a-zA-Z]/.test(ch) ? ch.toUpperCase() : '#';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(t);
  });
  const keys = Array.from(groups.keys()).sort((a, b) => a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b));

  body.innerHTML = keys.map(k => {
    const items = groups.get(k)!;
    return `<div class="md-group" data-group="${k}">
      <div class="md-group-label">${k === '#' ? '中文应用' : k}</div>
      <div class="md-grid" data-grid="${k}">${items.map(() => '').join('')}</div>
    </div>`;
  }).join('') || '<div class="recents-empty">没有匹配的应用</div>';
  keys.forEach(k => {
    const grid = body.querySelector(`[data-grid="${k}"]`)!;
    groups.get(k)!.forEach(t => grid.appendChild(makeDrawerApp(t)));
  });

  // 右侧字母索引：A-Z 全量展示，点击跳到对应组（无则跳最近）
  const index = drawerEl.querySelector('#md-index')!;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  index.innerHTML = alphabet.map(c => {
    const active = keys.includes(c) ? ' active' : '';
    return `<span data-jump="${c}" class="${active}">${c}</span>`;
  }).join('') + `<span data-jump="#" class="${keys.includes('#') ? 'active' : ''}">#</span>`;
  index.querySelectorAll('[data-jump]').forEach(el => el.addEventListener('click', () => {
    const k = (el as HTMLElement).dataset.jump!;
    body.querySelector(`[data-group="${k}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  animateEntrance(body.querySelectorAll('.md-app'));
}

function makeDrawerApp(t: Tool): HTMLElement {
  const el = document.createElement('div');
  el.className = 'md-app';
  el.dataset.appName = t.name;
  el.innerHTML = `
    <div class="md-app-ico" style="--ico:${t.color || '#3b82f6'}">${toolGlyph(t.inlineType, t.mark)}</div>
    <span class="md-app-name">${t.name}</span>`;
  el.addEventListener('click', () => { if (!justDragged) bus.emit(EVT.OPEN_APP, t); });
  bindMergeDrag(el, t);
  return el;
}

/** 文件夹视图：显示文件夹内应用，支持长按拖出/拖入 */
function openFolder(id: string) {
  currentFolderId = id;
  const ws = loadWorkspace();
  const folders = [...categoryFolders(), ...customFolders(ws)];
  const f = folders.find(x => x.id === id);
  if (!f) return;
  folderViewEl.innerHTML = `
    <div class="mfv-head">
      <button class="mfv-back" id="mfv-back">${icon('back')}</button>
      <div class="mfv-title"><b>${f.name}</b><small>${f.tools.length} 个应用</small></div>
      <div style="width:38px"></div>
    </div>
    <div class="mfv-grid" id="mfv-grid"></div>
    <div class="mfv-hint">长按图标可拖到桌面或叠到其它图标上合并</div>`;
  folderViewEl.classList.add('open');
  folderViewEl.querySelector('#mfv-back')!.addEventListener('click', closeFolder);
  const grid = folderViewEl.querySelector('#mfv-grid')!;
  f.tools.forEach(t => grid.appendChild(makeDrawerApp(t)));
  animateEntrance(grid.querySelectorAll('.md-app'));
}
function closeFolder() {
  currentFolderId = null;
  folderViewEl.classList.remove('open');
  renderHome();
}

/** iOS 式长按合并：拖一个图标叠到另一个图标上成文件夹；拖到空白处移出 */
let justDragged = false;
function bindMergeDrag(el: HTMLElement, t: Tool) {
  let pressTimer: number | null = null;
  let dragging = false;
  let ghost: HTMLElement | null = null;
  let sx = 0, sy = 0, lx = 0, ly = 0;
  let movedBeforeHold = false;

  const beginDrag = (x: number, y: number) => {
    dragging = true; justDragged = true;
    el.classList.add('dragging');
    document.body.classList.add('m-dragging');
    ghost = document.createElement('div');
    ghost.className = 'm-merge-ghost';
    ghost.style.cssText = `left:${x - 30}px;top:${y - 30}px`;
    ghost.innerHTML = `<div class="md-app-ico" style="--ico:${t.color || '#3b82f6'}">${toolGlyph(t.inlineType, t.mark)}</div>`;
    document.body.appendChild(ghost);
    bus.emit(EVT.TOAST, { msg: '拖到另一个图标上合并，拖到空白处移出' });
  };
  const start = (x: number, y: number) => {
    sx = x; sy = y; lx = x; ly = y; movedBeforeHold = false;
    pressTimer = window.setTimeout(() => {
      if (!movedBeforeHold) beginDrag(x, y);
    }, 380);
  };
  const move = (x: number, y: number) => {
    lx = x; ly = y;
    // 长按触发前移动过大 → 视为滚动，取消长按
    if (!dragging && Math.hypot(x - sx, y - sy) > 12) movedBeforeHold = true;
    if (!dragging || !ghost) return;
    ghost.style.left = (x - 30) + 'px'; ghost.style.top = (y - 30) + 'px';
    // 隐藏幽灵自身以便命中下方目标
    ghost.style.pointerEvents = 'none';
    clearTargets();
    const under = document.elementFromPoint(x, y)?.closest('.md-app') as HTMLElement | null;
    if (under && under !== el) under.classList.add('merge-target');
  };
  const cleanup = () => {
    if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
    el.classList.remove('dragging');
    document.body.classList.remove('m-dragging');
    ghost?.remove(); ghost = null;
    clearTargets();
  };
  const end = (x: number, y: number) => {
    if (!dragging) { cleanup(); return; }
    dragging = false; cleanup();
    const under = document.elementFromPoint(x, y)?.closest('.md-app') as HTMLElement | null;
    if (under && under !== el && under.dataset.appName) {
      mergeIntoFolder(t.name, under.dataset.appName!);
    } else {
      moveToRoot(t.name);
    }
    setTimeout(() => { justDragged = false; }, 180);
  };

  // 触摸事件：长按后用 preventDefault 阻止页面滚动（passive:false）
  el.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    start(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    const tch = e.touches[0]; if (!tch) return;
    if (dragging && e.cancelable) e.preventDefault();
    move(tch.clientX, tch.clientY);
  }, { passive: false });
  el.addEventListener('touchend', (e) => {
    const tch = e.changedTouches[0];
    end(tch ? tch.clientX : lx, tch ? tch.clientY : ly);
  }, { passive: true });
  el.addEventListener('touchcancel', () => end(lx, ly));
  // 鼠标（桌面预览）
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return; // 触摸交给 touch 事件
    start(e.clientX, e.clientY);
  });
  el.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') move(e.clientX, e.clientY); });
  el.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') end(e.clientX, e.clientY); });
}
function clearTargets() { document.querySelectorAll('.merge-target').forEach(e => e.classList.remove('merge-target')); }

/** 把两个应用合并进一个新文件夹 */
function mergeIntoFolder(nameA: string, nameB: string) {
  const ws = loadWorkspace();
  const existing = findAssignment(nameA) || findAssignment(nameB);
  const folder: WorkspaceFolder = { id: uid(), name: '新文件夹', color: '#5b8def' };
  ws.folders.push(folder);
  ws.assignments[nameA] = folder.id;
  ws.assignments[nameB] = folder.id;
  ws.hidden = ws.hidden.filter(n => n !== nameA && n !== nameB);
  saveWorkspace(ws);
  bus.emit('workspace-changed');
  bus.emit(EVT.TOAST, { msg: `已合并为「${folder.name}」` });
  if (currentFolderId) closeFolder();
}
function findAssignment(name: string): string | undefined {
  const ws = loadWorkspace();
  return ws.assignments[name] || (ws.customApps.find(a => a.name === name) as any)?.folderId;
}
/** 移到桌面根：取消归类/隐藏 */
function moveToRoot(name: string) {
  const ws = loadWorkspace();
  delete ws.assignments[name];
  ws.hidden = ws.hidden.filter(n => n !== name);
  const custom = ws.customApps.find(a => a.name === name);
  if (custom) delete custom.folderId;
  saveWorkspace(ws);
  bus.emit('workspace-changed');
  bus.emit(EVT.TOAST, { msg: '已移到桌面根' });
}

/** 供导航调用：返回 / 主页 */
export function mobileCloseTop(): boolean {
  if (drawerEl.classList.contains('open')) { closeDrawer(); return true; }
  if (currentFolderId) { closeFolder(); return true; }
  return false;
}
export function mobileGoHome() {
  closeDrawer();
  if (currentFolderId) closeFolder();
}
