import { bus, EVT } from '../core/bus';
import {
  closeTopWindow, closeAllWindows, getOpenWins, restoreWin,
  closeWinById, type WinRec
} from './windowManager';
import { icon, toolGlyph } from '../core/icons';
import { animateRecentsIn } from '../fx/anim';

/**
 * 手机版系统导航：底部三键（返回 / 主页 / 多任务）+ 全面屏手势
 * 多任务 = 真正有用的进程切换器：大卡片 + 应用名 + 关闭 + 全部关闭。
 */
let recentsEl: HTMLElement;
// 由当前 shell 注入的返回/主页实现（桌面 or 手机）
let shellCloseTop: () => boolean = () => false;
let shellCloseAll: () => void = () => {};

export function initMobileNav(handlers?: { closeTopFolder?: () => boolean; closeAllFolders?: () => void }) {
  if (handlers?.closeTopFolder) shellCloseTop = handlers.closeTopFolder;
  if (handlers?.closeAllFolders) shellCloseAll = handlers.closeAllFolders;
  const bar = document.createElement('div');
  bar.id = 'mobile-nav';
  bar.innerHTML = `
    <button class="nav-btn" data-nav="back" aria-label="返回"><span>${icon('back')}</span></button>
    <button class="nav-btn" data-nav="home" aria-label="主页"><span>${icon('home')}</span></button>
    <button class="nav-btn" data-nav="recents" aria-label="多任务"><span>${icon('recents')}</span></button>`;
  document.body.appendChild(bar);

  recentsEl = document.createElement('div');
  recentsEl.id = 'recents-view';
  recentsEl.innerHTML = `
    <div class="recents-head">
      <div><b>多任务</b><span id="recents-count">0 个运行中</span></div>
      <button id="recents-clear">全部关闭</button>
    </div>
    <div class="recents-list" id="recents-list"></div>
    <div class="recents-hint">点按卡片恢复 · 上滑卡片关闭</div>`;
  document.body.appendChild(recentsEl);

  bar.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const nav = (btn as HTMLElement).dataset.nav;
      if (nav === 'back') doBack();
      else if (nav === 'home') doHome();
      else if (nav === 'recents') toggleRecents();
    });
  });

  recentsEl.querySelector('#recents-clear')!.addEventListener('click', () => {
    closeAllWindows();
    renderRecents();
  });
  recentsEl.addEventListener('click', (e) => { if (e.target === recentsEl) closeRecents(); });

  initGestures();
}

export function doBack() {
  closeRecents();
  if (closeTopWindow()) return;
  if (shellCloseTop()) return;
  bus.emit(EVT.LOCK_OPEN);
}

export function doHome() {
  closeRecents();
  closeAllWindows();
  shellCloseAll();
}

function toggleRecents() {
  if (recentsEl.classList.contains('active')) closeRecents();
  else { renderRecents(); recentsEl.classList.add('active'); }
}
function closeRecents() { recentsEl?.classList.remove('active'); }

function renderRecents() {
  const list = document.getElementById('recents-list') as HTMLElement;
  const count = document.getElementById('recents-count') as HTMLElement;
  if (!list) return;
  const wins: WinRec[] = getOpenWins();
  count.textContent = `${wins.length} 个运行中`;
  list.innerHTML = '';
  if (!wins.length) {
    list.innerHTML = `
      <div class="recents-empty">
        <div class="re-icon">${icon('recents')}</div>
        <b>暂无运行中的应用</b>
        <span>回到桌面打开一个应用，它就会出现在这里</span>
      </div>`;
    return;
  }
  const cards: HTMLElement[] = [];
  wins.forEach(w => {
    const card = document.createElement('div');
    card.className = 'recents-card';
    card.innerHTML = `
      <div class="rc-preview">
        <div class="rc-icon" style="background:${grad(w.tool.color || '#3b82f6')}">${toolGlyph(w.tool.inlineType, w.tool.mark)}</div>
        <span class="rc-state">运行中</span>
      </div>
      <div class="rc-name">${w.tool.name}</div>
      <button class="rc-close" title="关闭">${icon('close')}</button>`;
    card.querySelector('.rc-close')!.addEventListener('click', (e) => {
      e.stopPropagation(); closeWinById(w.id); renderRecents();
    });
    card.addEventListener('click', () => { restoreWin(w.id); closeRecents(); });
    let sy = 0;
    card.addEventListener('touchstart', (e) => { sy = e.touches[0].clientY; }, { passive: true });
    card.addEventListener('touchend', (e) => {
      if (sy - e.changedTouches[0].clientY > 60) { closeWinById(w.id); renderRecents(); }
    }, { passive: true });
    list.appendChild(card);
    cards.push(card);
  });
  animateRecentsIn(cards);
}

function grad(color: string): string {
  return `linear-gradient(145deg, ${color}, color-mix(in srgb, ${color} 65%, #000))`;
}

/** 全面屏手势 */
function initGestures() {
  let sx = 0, sy = 0, st = 0, tracking = false;
  const EDGE = 26;
  document.addEventListener('touchstart', (e) => {
    if (window.innerWidth >= 768) return;
    if (recentsEl.classList.contains('active')) return;
    const t = e.touches[0];
    sx = t.clientX; sy = t.clientY; st = Date.now();
    tracking = (sx <= EDGE) || (sy >= window.innerHeight - 34);
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    if (!tracking || window.innerWidth >= 768) return;
    tracking = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy, dt = Date.now() - st;
    if (sx <= EDGE && dx > 70 && Math.abs(dy) < 90) { doBack(); return; }
    if (sy >= window.innerHeight - 34 && dy < -80 && Math.abs(dx) < 110) {
      if (dt > 320) { renderRecents(); recentsEl.classList.add('active'); }
      else doHome();
    }
  }, { passive: true });
}
