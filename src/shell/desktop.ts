import type { Tool } from '../core/types';
import { TOOLS, CATEGORIES } from '../data/tools';
import { store } from '../core/store';
import { bus, EVT } from '../core/bus';
import { SYSTEM_APPS } from '../apps/registry';
import { openApp, getOpenWins } from './windowManager';
import { icon, toolGlyph, categoryGlyph } from '../core/icons';
import { animateEntrance } from '../fx/anim';
import { loadWorkspace, saveWorkspace, customAppToTool, type Workspace } from '../core/workspace';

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
    fgrid.appendChild(makeFolderIcon(cat, categoryColor(cat), `${tools.length} · 分类`, () => openCategoryFolder(cat)));
  });
  ws.folders.forEach(f => {
    const count = ws.customApps.filter(a => a.folderId === f.id).length + Object.values(ws.assignments).filter(id => id === f.id).length;
    fgrid.appendChild(makeFolderIcon(f.name, f.color, `${count} · 自定义`, () => openCustomFolder(f.id), f.id));
  });

  // 应用：根目录内置 + 自定义
  const ag = panel.querySelector('#app-grid')!;
  rootBuiltins.forEach(t => ag.appendChild(makeAppIcon(t)));
  rootCustoms.forEach(a => ag.appendChild(makeAppIcon(customAppToTool(a), a.id)));

  // 小组件
  renderWidgets(panel.querySelector('#widgets')!, ws);
  bindHead(panel);
  animateEntrance(panel.querySelectorAll('#app-grid .app-icon, #folder-grid .app-icon'));
}

/** 手机版面板：专属布局，不照搬电脑版 */
function renderMobilePanel(panel: HTMLElement) {
  const ws = loadWorkspace();
  const { rootBuiltins, rootCustoms } = resolveWorkspace(ws);

  // 常用工具：固定高频 + 最近使用，去重
  const hot = store.getHotTools(4).map(n => TOOLS.find(t => t.name === n)).filter(Boolean) as Tool[];
  const quickNames = new Set([...QUICK_NAMES, ...hot.map(t => t.name)]);
  const quickTools = Array.from(quickNames).map(n => TOOLS.find(t => t.name === n)).filter(Boolean) as Tool[];

  // 全部应用：排除已在常用工具里的，避免重复入口
  const restBuiltins = rootBuiltins.filter(t => !quickNames.has(t.name));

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
      <div class="mob-apps" id="quick-grid"></div>
    </div>
    <div class="mob-section">
      <div class="section-label">文件夹</div>
      <div class="mob-apps" id="mob-folders"></div>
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
  // 常用工具：用统一图标网格（不再用 112px 大格）
  const qgrid = panel.querySelector('#quick-grid')!;
  quickTools.forEach(t => qgrid.appendChild(makeMobileApp(t)));

  // 文件夹（分类 + 自定义）
  const mf = panel.querySelector('#mob-folders')!;
  CATEGORIES.forEach(cat => {
    const tools = TOOLS.filter(t => t.category === cat);
    mf.appendChild(makeMobileFolder(cat, categoryColor(cat), tools.length, () => openCategoryFolder(cat)));
  });
  ws.folders.forEach(f => {
    const count = ws.customApps.filter(a => a.folderId === f.id).length + Object.values(ws.assignments).filter(id => id === f.id).length;
    mf.appendChild(makeMobileFolder(f.name, f.color, count, () => openCustomFolder(f.id), f.id));
  });

  // 全部应用（已排除常用工具）
  const ma = panel.querySelector('#mob-apps')!;
  restBuiltins.forEach(t => ma.appendChild(makeMobileApp(t)));
  rootCustoms.forEach(a => ma.appendChild(makeMobileApp(customAppToTool(a), a.id)));

  renderWidgets(panel.querySelector('#widgets')!, ws);
  bindHead(panel);
  animateEntrance(panel.querySelectorAll('.mob-app-item'));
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
  el.innerHTML = `<span class="qi-mark" style="color:${t.color || '#3b82f6'}">${toolGlyph(t.inlineType, t.mark)}</span><small>${t.name.length > 6 ? t.name.slice(0, 6) + '…' : t.name}</small>`;
  el.title = t.name;
  el.addEventListener('click', () => openApp(t));
  return el;
}

/** 统一图标内核：文件夹与应用同一套渐变、同一尺寸变量 */
function appIconInner(t: Tool, isFolder = false): string {
  const glyph = isFolder
    ? icon('folder')
    : t.inlineType
      ? toolGlyph(t.inlineType, t.mark)
      : (t.status === 'external' ? categoryGlyph(t.category) : toolGlyph(undefined, t.mark));
  const bg = isFolder ? (t as any).folderColor || '#64748b' : (t.color || '#3b82f6');
  return `<div class="ico app-ico${isFolder ? ' folder-ico' : ''}" style="--ico:${bg}">${glyph}<span class="ico-shine"></span></div>`;
}

function makeAppIcon(t: Tool, customId?: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'app-icon';
  el.dataset.appName = t.name;
  el.innerHTML = `${appIconInner(t)}<div class="lbl">${t.name}</div>`;
  el.title = `${t.name} — ${t.tagline}（长按拖动）`;
  bindAppDrag(el, t, customId);
  return el;
}

function makeMobileApp(t: Tool, customId?: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'mob-app-item';
  el.dataset.appName = t.name;
  el.innerHTML = `${appIconInner(t)}<span class="lbl">${t.name}</span>`;
  bindAppDrag(el, t, customId);
  return el;
}

/** 长按拖拽：把应用图标拖到文件夹图标上即可归类；拖到桌面根可移出 */
function bindAppDrag(el: HTMLElement, t: Tool, customId?: string) {
  let pressTimer: number | null = null;
  let dragging = false;
  let justDragged = false;
  let ghost: HTMLElement | null = null;
  let lastX = 0, lastY = 0;

  const start = (x: number, y: number) => {
    lastX = x; lastY = y;
    pressTimer = window.setTimeout(() => {
      dragging = true;
      el.classList.add('dragging');
      ghost = el.cloneNode(true) as HTMLElement;
      ghost.className = 'drag-ghost';
      ghost.style.left = x + 'px'; ghost.style.top = y + 'px';
      document.body.appendChild(ghost);
      document.body.classList.add('drag-active');
      bus.emit(EVT.TOAST, { msg: '拖到文件夹归类，拖到空白处移出' });
    }, 400);
  };
  const move = (x: number, y: number) => {
    lastX = x; lastY = y;
    if (!dragging || !ghost) return;
    ghost.style.left = (x - 30) + 'px'; ghost.style.top = (y - 30) + 'px';
    highlightDropTarget(x, y);
  };
  const cleanup = () => {
    if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
    el.classList.remove('dragging');
    ghost?.remove(); ghost = null;
    document.body.classList.remove('drag-active');
    clearDropHighlight();
  };
  const end = (x: number, y: number) => {
    if (!dragging) { cleanup(); return; }
    dragging = false;
    justDragged = true;
    cleanup();
    const target = document.elementFromPoint(x, y)?.closest('[data-folder-id]') as HTMLElement | null;
    const ws = loadWorkspace();
    if (target) {
      const fid = target.dataset.folderId!;
      if (customId) {
        const a = ws.customApps.find(a => a.id === customId); if (a) a.folderId = fid;
      } else {
        ws.assignments[t.name] = fid;
        ws.hidden = ws.hidden.filter(n => n !== t.name);
      }
      bus.emit(EVT.TOAST, { msg: `已移入「${target.dataset.folderName || '文件夹'}」` });
    } else {
      if (customId) { const a = ws.customApps.find(a => a.id === customId); if (a) delete a.folderId; }
      else { delete ws.assignments[t.name]; }
      bus.emit(EVT.TOAST, { msg: '已移回桌面根' });
    }
    saveWorkspace(ws);
    bus.emit('workspace-changed');
    setTimeout(() => { justDragged = false; }, 100);
  };

  el.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('.fm-actions')) return;
    // 用 pointer capture 保证手指/鼠标移出元素后仍能收到 move/up，避免 dragging 卡死
    try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    start(e.clientX, e.clientY);
  });
  el.addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
  el.addEventListener('pointerup', (e) => end(e.clientX, e.clientY));
  el.addEventListener('pointercancel', () => end(lastX, lastY));
  el.addEventListener('lostpointercapture', () => { if (dragging) end(lastX, lastY); });
  // 拖拽中阻止页面滚动（passive:false 才能 preventDefault）；非拖拽时允许正常滚动
  el.addEventListener('touchmove', (e) => { if (dragging && e.cancelable) e.preventDefault(); }, { passive: false });
  // 普通点击打开应用（拖拽后抑制一次 click）
  el.addEventListener('click', () => { if (!dragging && !justDragged) openApp(customId ? withCustomId(t, customId) : t); });
}

function highlightDropTarget(x: number, y: number) {
  clearDropHighlight();
  const t = document.elementFromPoint(x, y)?.closest('[data-folder-id]') as HTMLElement | null;
  t?.classList.add('drop-target');
}
function clearDropHighlight() { document.querySelectorAll('.drop-target').forEach(e => e.classList.remove('drop-target')); }

function makeFolderIcon(name: string, color: string, sub: string, onClick: () => void, folderId?: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'app-icon folder';
  if (folderId) { el.dataset.folderId = folderId; el.dataset.folderName = name; }
  const fake = { folderColor: color } as any;
  el.innerHTML = `${appIconInner(fake, true)}<div class="lbl">${name} <small>${sub}</small></div>`;
  el.addEventListener('click', onClick);
  return el;
}

function makeMobileFolder(name: string, color: string, count: number, onClick: () => void, folderId?: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'mob-app-item folder-item';
  if (folderId) { el.dataset.folderId = folderId; el.dataset.folderName = name; }
  const fake = { folderColor: color } as any;
  el.innerHTML = `${appIconInner(fake, true)}<span class="lbl">${name}</span>`;
  el.addEventListener('click', onClick);
  return el;
}

function withCustomId(t: Tool, id: string): Tool { (t as any).custom = id; return t; }

function categoryColor(cat: string): string {
  // 文件夹用与工具图标一致的柔和色，保持整体视觉统一
  return cat === '通用工具' ? '#5b8def' : cat === '原创外链' ? '#9b7bea' : cat === 'v/s' ? '#5b6472' : cat === 'LXH' ? '#8fb85a' : cat === '中V' ? '#4bb6e0' : '#9a8a72';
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
