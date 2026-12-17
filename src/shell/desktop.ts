import type { Tool, ThemeName } from '../core/types';
import { TOOLS, CATEGORIES, CATEGORY_THEME } from '../data/tools';
import { store, applyTheme } from '../core/store';
import { bus, EVT } from '../core/bus';
import { SYSTEM_APPS } from '../apps/registry';
import { openApp, getOpenWins } from './windowManager';

let root: HTMLElement;
let currentFolder: string | null = null;

const QUICK_NAMES = ['SHA-256 哈希', 'JSON 格式化', '图片压缩', '二维码生成器', '密码生成器', '时间戳转换'];
const DOCK_APPS = [
  { inlineType: 'filemanager', mark: '📁', color: '#0ea5e9', name: '文件管理器' },
  { inlineType: 'settings', mark: '⚙', color: '#64748b', name: '设置' }
];

export function initDesktop(mount: HTMLElement) {
  root = mount;
  buildDesktop();
  bus.on('dock-update', updateDockRunning);
}

function buildDesktop() {
  root.innerHTML = `
    <div class="desktop-wallpaper"></div>
    <div id="dock"></div>
    <div id="desktop">
      <div class="desk-panel" id="desk-panel"></div>
    </div>
    <div id="window-layer"></div>`;
  renderPanel();
  renderDock();
}

function userBlock(): string {
  return `
    <div class="desk-user" id="desk-user">
      <div class="avatar">宇</div>
      <span class="u-name">默认用户</span>
    </div>`;
}

function renderPanel() {
  const panel = document.getElementById('desk-panel')!;
  if (currentFolder) { renderFolder(panel, currentFolder); return; }

  const quick = QUICK_NAMES.map(n => TOOLS.find(t => t.name === n)).filter(Boolean) as Tool[];
  const hot = store.getHotTools(3).map(n => TOOLS.find(t => t.name === n)).filter(Boolean) as Tool[];
  const quickSet = new Set([...quick, ...hot]);

  const allInline = TOOLS.filter(t => t.status === 'inline');
  const otherApps = allInline.filter(t => !quickSet.has(t));

  panel.innerHTML = `
    <div class="desk-panel-head">
      ${userBlock()}
      <div class="desk-head-actions">
        <button class="desk-icon-btn" id="btn-fm" title="文件管理器">📁</button>
        <button class="desk-icon-btn" id="btn-set" title="设置">⚙</button>
        <button class="desk-icon-btn mobile-fold-btn" id="btn-fold" title="更多">☰</button>
      </div>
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
        <div class="section-label" style="margin-top:26px">其他应用 / Applications</div>
        <div class="app-grid" id="app-grid"></div>
        <div class="section-label" style="margin-top:26px">桌面小组件 / Widgets</div>
        <div class="widgets">
          <div class="widget"><h4>系统状态</h4><div style="display:flex;align-items:center;gap:8px"><span style="width:8px;height:8px;border-radius:50%;background:#22c55e;display:inline-block"></span> VoidWaveOS.ONLINE</div></div>
          <div class="widget"><h4>今日</h4><div id="widget-date" style="font-size:.9rem"></div></div>
          <div class="widget"><h4>应用数量</h4><div style="font-size:1.8rem;font-weight:300">${TOOLS.length + 2}</div></div>
        </div>
      </div>
    </div>`;

  // 时钟
  const tick = () => {
    const now = new Date();
    const c = document.getElementById('desk-clock'); if (!c) return;
    c.textContent = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
    (document.getElementById('desk-date') as HTMLElement).textContent = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
    const w = document.getElementById('widget-date'); if (w) w.textContent = now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
  };
  tick(); setInterval(() => { if (document.getElementById('desk-clock')) tick(); }, 1000);

  // 常用工具
  const qgrid = document.getElementById('quick-grid')!;
  quick.forEach(t => qgrid.appendChild(makeQuickItem(t)));
  const rgrid = document.getElementById('recent-grid')!;
  if (hot.length) hot.forEach(t => rgrid.appendChild(makeQuickItem(t)));
  else rgrid.innerHTML = '<div style="font-size:.72rem;opacity:.5">暂无记录</div>';

  // 文件夹
  const fgrid = document.getElementById('folder-grid')!;
  CATEGORIES.forEach(cat => {
    const tools = TOOLS.filter(t => t.category === cat);
    const icon = document.createElement('div');
    icon.className = 'app-icon folder';
    const color = cat === '通用工具' ? '#2563eb' : cat === '原创外链' ? '#7c3aed' : cat === 'v/s' ? '#000' : cat === 'LXH' ? '#9EB26A' : cat === '中V' ? '#0ea5e9' : '#5a4632';
    icon.innerHTML = `<div class="ico" style="background:${color}">▤<span class="ico-dot" style="background:${color}"></span></div><div class="lbl">${cat} <small>(${tools.length})</small></div>`;
    icon.addEventListener('dblclick', () => openFolder(cat));
    icon.addEventListener('click', (e) => { if (e.detail > 1) return; setTimeout(() => { if (e.detail < 2) openFolder(cat); }, 220); });
    fgrid.appendChild(icon);
  });

  // 其他应用
  const ag = document.getElementById('app-grid')!;
  otherApps.forEach(t => ag.appendChild(makeAppIcon(t)));

  // 事件
  document.getElementById('desk-user')!.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[0]));
  document.getElementById('btn-set')!.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[0]));
  document.getElementById('btn-fm')!.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[1]));
  document.getElementById('btn-fold')?.addEventListener('click', () => {
    const main = document.getElementById('desk-main')!;
    main.style.display = main.style.display === 'none' ? 'block' : 'none';
  });
}

function makeQuickItem(t: Tool): HTMLElement {
  const el = document.createElement('div');
  el.className = 'quick-item';
  el.innerHTML = `<span style="color:${t.color || '#3b82f6'}">◆</span><small>${t.name.length > 6 ? t.name.slice(0, 6) + '…' : t.name}</small>`;
  el.title = t.name;
  el.addEventListener('click', () => openApp(t));
  return el;
}

function makeAppIcon(t: Tool): HTMLElement {
  const el = document.createElement('div');
  el.className = 'app-icon';
  const label = t.mark.slice(0, 5);
  const fontSize = label.length >= 5 ? '1rem' : label.length === 4 ? '1.15rem' : '1.4rem';
  el.innerHTML = `<div class="ico" style="background:${t.color || '#3b82f6'};font-size:${fontSize};letter-spacing:0">${label}</div><div class="lbl">${t.name}</div>`;
  el.title = `${t.name} — ${t.tagline}`;
  el.addEventListener('click', () => openApp(t));
  return el;
}

function openFolder(cat: string) {
  currentFolder = cat;
  applyTheme((CATEGORY_THEME[cat] || '通用工具') as ThemeName);
  renderPanel();
}

/** 返回上一级（文件夹 → 桌面），返回是否消费了这次返回 */
export function closeTopFolder(): boolean {
  if (!currentFolder) return false;
  currentFolder = null;
  applyTheme(store.getTheme());
  renderPanel();
  return true;
}

/** 回到桌面根（主页键）：退出文件夹并恢复用户选定主题 */
export function closeAllFolders() {
  if (!currentFolder) return;
  currentFolder = null;
  applyTheme(store.getTheme());
  renderPanel();
}

function renderFolder(panel: HTMLElement, cat: string) {
  const tools = TOOLS.filter(t => t.category === cat);
  panel.innerHTML = `
    <div class="desk-panel-head">
      <div class="crumb" id="crumb-back" style="cursor:pointer;font-size:.9rem">‹ 返回桌面 / <b>${cat}</b></div>
      <div class="desk-head-actions">
        <button class="desk-icon-btn" id="btn-fm" title="文件管理器">📁</button>
        <button class="desk-icon-btn" id="btn-set" title="设置">⚙</button>
      </div>
    </div>
    <div class="folder-view">
      <div class="section-label">${cat} · ${tools.length} 个应用</div>
      <div class="app-grid" id="folder-apps"></div>
    </div>`;
  const grid = panel.querySelector('#folder-apps')!;
  tools.forEach(t => grid.appendChild(makeAppIcon(t)));
  panel.querySelector('#crumb-back')!.addEventListener('click', () => { currentFolder = null; applyTheme(store.getTheme()); renderPanel(); });
  panel.querySelector('#btn-fm')!.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[1]));
  panel.querySelector('#btn-set')!.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[0]));
}

function renderDock() {
  const dock = document.getElementById('dock')!;
  dock.innerHTML = '';
  DOCK_APPS.forEach(a => {
    const b = document.createElement('button');
    b.className = 'dock-item'; b.style.background = a.color; b.title = a.name;
    b.innerHTML = `${a.mark}<span class="running-dot" style="display:none"></span>`;
    b.addEventListener('click', () => {
      const tool = SYSTEM_APPS.find(s => s.inlineType === a.inlineType)!;
      bus.emit(EVT.OPEN_APP, tool);
    });
    dock.appendChild(b);
  });
}

function updateDockRunning() {
  const openWins = getOpenWins();
  const dock = document.getElementById('dock'); if (!dock) return;
  DOCK_APPS.forEach((a, i) => {
    const item = dock.children[i] as HTMLElement; if (!item) return;
    const dot = item.querySelector('.running-dot') as HTMLElement;
    if (dot) dot.style.display = openWins.some(w => w.tool.inlineType === a.inlineType) ? 'block' : 'none';
  });
}
