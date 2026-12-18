import type { Tool } from '../core/types';
import { TOOLS, CATEGORIES } from '../data/tools';
import { store } from '../core/store';
import { bus, EVT } from '../core/bus';
import { SYSTEM_APPS } from '../apps/registry';
import { openApp, getOpenWins } from './windowManager';
import { icon } from '../core/icons';
import { loadWorkspace, customAppToTool, type Workspace } from '../core/workspace';

let root: HTMLElement;
let currentFolder: string | null = null;      // 内置分类文件夹
let currentCustomFolder: string | null = null; // 自定义文件夹 id

const QUICK_NAMES = ['SHA-256 哈希', 'JSON 格式化', '图片压缩', '二维码生成器', '密码生成器', '时间戳转换'];

export function initDesktop(mount: HTMLElement) {
  root = mount;
  bus.on('dock-update', updateDockRunning);
  bus.on('workspace-changed', () => { if (document.getElementById('desk-panel')) renderPanel(); });
  buildDesktop();
}

function isMobile() { return window.innerWidth < 768; }

function buildDesktop() {
  root.innerHTML = `
    <div class="desktop-wallpaper"></div>
    <div id="dock"></div>
    <div id="desktop"><div class="desk-panel" id="desk-panel"></div></div>
    <div id="window-layer"></div>`;
  renderPanel();
  renderDock();
}

function userBlock(): string {
  return `<div class="desk-user" id="desk-user">
      <span class="avatar">${icon('user')}</span><span class="u-name">默认用户</span>
    </div>`;
}

function headActions(): string {
  return `<div class="desk-head-actions">
      <button class="desk-icon-btn" id="btn-fm" title="文件管理器">${icon('filemanager')}</button>
      <button class="desk-icon-btn" id="btn-work" title="工作区管理">${icon('app')}</button>
      <button class="desk-icon-btn" id="btn-set" title="设置">${icon('settings')}</button>
    </div>`;
}

/** 解析工作区：返回桌面根的内置工具、自定义应用、文件夹列表 */
function resolveWorkspace(ws: Workspace) {
  const rootBuiltins = TOOLS.filter(t =>
    !ws.hidden.includes(t.name) && !ws.assignments[t.name]
  );
  const rootCustoms = ws.customApps.filter(a => !a.folderId);
  return { rootBuiltins, rootCustoms };
}

function renderPanel() {
  const panel = document.getElementById('desk-panel');
  if (!panel) return;
  if (currentFolder) { renderCategoryFolder(panel, currentFolder); return; }
  if (currentCustomFolder) { renderCustomFolder(panel, currentCustomFolder); return; }
  if (isMobile()) { renderMobilePanel(panel); return; }
  renderDesktopPanel(panel);
}

/** 桌面版面板 */
function renderDesktopPanel(panel: HTMLElement) {
  const ws = loadWorkspace();
  const { rootBuiltins, rootCustoms } = resolveWorkspace(ws);
  const hot = store.getHotTools(3).map(n => TOOLS.find(t => t.name === n)).filter(Boolean) as Tool[];

  panel.innerHTML = `
    <div class="desk-panel-head">
      ${userBlock()}
      ${headActions()}
    </div>
    <div class="desk-layout">
      <div class="desk-sidebar">
        <div class="desk-clock" id="desk-clock">00:00</div>
        <div class="desk-clock-date" id="desk-date"></div>
        <div class="side-title">常用工具</div>
        <div class="quick-grid" id="quick-grid"></div>
        <div class="side-title">最近使用</div>
        <div class="quick-grid" id="recent-grid"></div>
      </div>
      <div class="desk-main" id="desk-main">
        <div class="section-label">文件夹 / Folders</div>
        <div class="app-grid" id="folder-grid"></div>
        <div class="section-label" style="margin-top:26px">应用 / Applications</div>
        <div class="app-grid" id="app-grid"></div>
        <div class="section-label" style="margin-top:26px">桌面小组件 / Widgets</div>
        <div class="widgets" id="widgets"></div>
      </div>
    </div>`;

  startClock();
  // 常用工具
  const qgrid = panel.querySelector('#quick-grid')!;
  QUICK_NAMES.forEach(n => { const t = TOOLS.find(x => x.name === n); if (t) qgrid.appendChild(makeQuickItem(t)); });
  const rgrid = panel.querySelector('#recent-grid')!;
  if (hot.length) hot.forEach(t => rgrid.appendChild(makeQuickItem(t)));
  else rgrid.innerHTML = '<div class="muted-note">暂无记录</div>';

  // 文件夹：内置分类 + 自定义
  const fgrid = panel.querySelector('#folder-grid')!;
  CATEGORIES.forEach(cat => {
    const tools = TOOLS.filter(t => t.category === cat);
    fgrid.appendChild(makeFolderIcon(cat, categoryColor(cat), `${tools.length} · 分类` , () => openCategoryFolder(cat)));
  });
  ws.folders.forEach(f => {
    const count = ws.customApps.filter(a => a.folderId === f.id).length + Object.values(ws.assignments).filter(id => id === f.id).length;
    fgrid.appendChild(makeFolderIcon(f.name, f.color, `${count} · 自定义`, () => openCustomFolder(f.id)));
  });

  // 应用：根目录内置 + 自定义
  const ag = panel.querySelector('#app-grid')!;
  rootBuiltins.forEach(t => ag.appendChild(makeAppIcon(t)));
  rootCustoms.forEach(a => ag.appendChild(makeAppIcon(customAppToTool(a), a.id)));

  // 小组件
  renderWidgets(panel.querySelector('#widgets')!, ws);
  bindHead(panel);
}

/** 手机版面板：专属布局，不照搬电脑版 */
function renderMobilePanel(panel: HTMLElement) {
  const ws = loadWorkspace();
  const { rootBuiltins, rootCustoms } = resolveWorkspace(ws);
  const hot = store.getHotTools(4).map(n => TOOLS.find(t => t.name === n)).filter(Boolean) as Tool[];

  panel.innerHTML = `
    <div class="mob-panel-head">
      <span class="avatar">${icon('user')}</span>
      ${headActions()}
    </div>
    <div class="mob-hero">
      <div class="mob-clock" id="desk-clock">00:00</div>
      <div class="mob-clock-date" id="desk-date"></div>
    </div>
    <div class="mob-section">
      <div class="section-label">常用工具</div>
      <div class="quick-grid" id="quick-grid"></div>
    </div>
    <div class="mob-section">
      <div class="section-label">文件夹</div>
      <div class="mob-folders" id="mob-folders"></div>
    </div>
    <div class="mob-section">
      <div class="section-label">全部应用</div>
      <div class="mob-apps" id="mob-apps"></div>
    </div>
    <div class="mob-section" id="mob-widgets-wrap">
      <div class="section-label">小组件</div>
      <div class="widgets" id="widgets"></div>
    </div>`;

  startClock();
  const qgrid = panel.querySelector('#quick-grid')!;
  (hot.length ? hot : QUICK_NAMES.map(n => TOOLS.find(t => t.name === n)).filter(Boolean) as Tool[]).forEach(t => qgrid.appendChild(makeQuickItem(t)));

  // 文件夹（分类 + 自定义）
  const mf = panel.querySelector('#mob-folders')!;
  CATEGORIES.forEach(cat => {
    const tools = TOOLS.filter(t => t.category === cat);
    mf.appendChild(makeMobileFolder(cat, categoryColor(cat), tools.length, () => openCategoryFolder(cat)));
  });
  ws.folders.forEach(f => {
    const count = ws.customApps.filter(a => a.folderId === f.id).length + Object.values(ws.assignments).filter(id => id === f.id).length;
    mf.appendChild(makeMobileFolder(f.name, f.color, count, () => openCustomFolder(f.id)));
  });

  // 全部应用
  const ma = panel.querySelector('#mob-apps')!;
  rootBuiltins.forEach(t => ma.appendChild(makeMobileApp(t)));
  rootCustoms.forEach(a => ma.appendChild(makeMobileApp(customAppToTool(a), a.id)));

  renderWidgets(panel.querySelector('#widgets')!, ws);
  bindHead(panel);
}

function renderWidgets(container: HTMLElement, ws: Workspace) {
  container.innerHTML = '';
  container.innerHTML += `
    <div class="widget"><h4>系统状态</h4><div class="w-status"><span class="status-dot"></span> VoidWaveOS.ONLINE</div></div>
    <div class="widget"><h4>应用数量</h4><div class="w-big">${TOOLS.length + ws.customApps.length + 2}</div></div>`;
  ws.widgets.forEach(w => {
    const el = document.createElement('div');
    el.className = 'widget';
    el.innerHTML = `<h4>${w.title}</h4><div class="w-text">${escapeHtml(w.content)}</div>`;
    container.appendChild(el);
  });
}

function startClock() {
  const tick = () => {
    const now = new Date();
    const c = document.getElementById('desk-clock'); if (!c) return;
    c.textContent = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
    const d = document.getElementById('desk-date');
    if (d) d.textContent = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  };
  tick();
  // 避免重复定时器：用全局单例
  if (!(window as any).__vwClockTimer) (window as any).__vwClockTimer = setInterval(tick, 1000);
}

function bindHead(panel: HTMLElement) {
  panel.querySelector('#desk-user')?.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[0]));
  panel.querySelector('#btn-set')?.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[0]));
  panel.querySelector('#btn-work')?.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[2]));
  panel.querySelector('#btn-fm')?.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[1]));
}

function makeQuickItem(t: Tool): HTMLElement {
  const el = document.createElement('div');
  el.className = 'quick-item';
  el.innerHTML = `<span class="qi-mark" style="color:${t.color || '#3b82f6'}">${(t.mark || 'A').slice(0, 3)}</span><small>${t.name.length > 6 ? t.name.slice(0, 6) + '…' : t.name}</small>`;
  el.title = t.name;
  el.addEventListener('click', () => openApp(t));
  return el;
}

function makeAppIcon(t: Tool, customId?: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'app-icon';
  const label = t.mark.slice(0, 5);
  const fontSize = label.length >= 5 ? '1rem' : label.length === 4 ? '1.15rem' : '1.4rem';
  el.innerHTML = `<div class="ico" style="background:${t.color || '#3b82f6'};font-size:${fontSize}">${label}</div><div class="lbl">${t.name}</div>`;
  el.title = `${t.name} — ${t.tagline}`;
  el.addEventListener('click', () => openApp(customId ? withCustomId(t, customId) : t));
  return el;
}

function makeMobileApp(t: Tool, customId?: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'mob-app-item';
  el.innerHTML = `<div class="ico" style="background:${t.color || '#3b82f6'}">${t.mark.slice(0, 4)}</div><span class="lbl">${t.name}</span>`;
  el.addEventListener('click', () => openApp(customId ? withCustomId(t, customId) : t));
  return el;
}

function makeFolderIcon(name: string, color: string, sub: string, onClick: () => void): HTMLElement {
  const el = document.createElement('div');
  el.className = 'app-icon folder';
  el.innerHTML = `<div class="ico folder-ico" style="--fc:${color}">${icon('folder')}</div><div class="lbl">${name} <small>${sub}</small></div>`;
  el.addEventListener('click', onClick);
  return el;
}

function makeMobileFolder(name: string, color: string, count: number, onClick: () => void): HTMLElement {
  const el = document.createElement('div');
  el.className = 'mob-folder-item';
  el.innerHTML = `<div class="ico" style="background:${color}">${icon('folder')}</div><span class="lbl">${name}</span><small>${count}</small>`;
  el.addEventListener('click', onClick);
  return el;
}

function withCustomId(t: Tool, id: string): Tool { (t as any).custom = id; return t; }

function categoryColor(cat: string): string {
  return cat === '通用工具' ? '#2563eb' : cat === '原创外链' ? '#7c3aed' : cat === 'v/s' ? '#111827' : cat === 'LXH' ? '#65a30d' : cat === '中V' ? '#0284c7' : '#78716c';
}

function escapeHtml(s: string) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!)); }

// ---------- 文件夹视图 ----------
function renderCategoryFolder(panel: HTMLElement, cat: string) {
  const tools = TOOLS.filter(t => t.category === cat);
  panel.innerHTML = `
    <div class="desk-panel-head">
      <div class="crumb" id="crumb-back">${icon('back')} 返回桌面 / <b>${cat}</b></div>
      ${headActions()}
    </div>
    <div class="section-label">${cat} · ${tools.length} 个应用</div>
    <div class="app-grid" id="folder-apps"></div>`;
  const grid = panel.querySelector('#folder-apps')!;
  tools.forEach(t => grid.appendChild(makeAppIcon(t)));
  bindFolderBack(panel);
}

function renderCustomFolder(panel: HTMLElement, id: string) {
  const ws = loadWorkspace();
  const f = ws.folders.find(x => x.id === id);
  if (!f) { currentCustomFolder = null; renderPanel(); return; }
  const customs = ws.customApps.filter(a => a.folderId === id).map(customAppToTool);
  const builtins = TOOLS.filter(t => ws.assignments[t.name] === id);
  panel.innerHTML = `
    <div class="desk-panel-head">
      <div class="crumb" id="crumb-back">${icon('back')} 返回桌面 / <b>${f.name}</b></div>
      ${headActions()}
    </div>
    <div class="section-label">${f.name} · ${customs.length + builtins.length} 个应用</div>
    <div class="app-grid" id="folder-apps"></div>`;
  const grid = panel.querySelector('#folder-apps')!;
  builtins.forEach(t => grid.appendChild(makeAppIcon(t)));
  ws.customApps.filter(a => a.folderId === id).forEach(a => grid.appendChild(makeAppIcon(customAppToTool(a), a.id)));
  bindFolderBack(panel);
}

function bindFolderBack(panel: HTMLElement) {
  panel.querySelector('#crumb-back')?.addEventListener('click', () => {
    currentFolder = null; currentCustomFolder = null; renderPanel();
  });
  panel.querySelector('#btn-set')?.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[0]));
  panel.querySelector('#btn-work')?.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[2]));
  panel.querySelector('#btn-fm')?.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[1]));
}

function openCategoryFolder(cat: string) { currentFolder = cat; currentCustomFolder = null; renderPanel(); }
function openCustomFolder(id: string) { currentCustomFolder = id; currentFolder = null; renderPanel(); }

export function closeTopFolder(): boolean {
  if (!currentFolder && !currentCustomFolder) return false;
  currentFolder = null; currentCustomFolder = null; renderPanel(); return true;
}
export function closeAllFolders() {
  if (!currentFolder && !currentCustomFolder) return;
  currentFolder = null; currentCustomFolder = null; renderPanel();
}

function renderDock() {
  const dock = document.getElementById('dock');
  if (!dock) return;
  dock.innerHTML = '';
  const apps = [SYSTEM_APPS[1], SYSTEM_APPS[2], SYSTEM_APPS[0]]; // FM, Work, Settings
  apps.forEach(a => {
    const b = document.createElement('button');
    b.className = 'dock-item'; b.style.background = a.color || '#64748b'; b.title = a.name;
    b.innerHTML = icon(a.inlineType === 'filemanager' ? 'filemanager' : a.inlineType === 'workspace' ? 'app' : 'settings') + '<span class="running-dot" style="display:none"></span>';
    b.addEventListener('click', () => bus.emit(EVT.OPEN_APP, a));
    dock.appendChild(b);
  });
}

function updateDockRunning() {
  const openWins = getOpenWins();
  const dock = document.getElementById('dock'); if (!dock) return;
  Array.from(dock.children).forEach((item, i) => {
    const dot = (item as HTMLElement).querySelector('.running-dot') as HTMLElement;
    if (!dot) return;
    const ids = ['filemanager', 'workspace', 'settings'];
    dot.style.display = openWins.some(w => w.tool.inlineType === ids[i]) ? 'block' : 'none';
  });
}
