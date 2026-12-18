import { bus, EVT } from '../core/bus';
import {
  closeTopWindow, closeAllWindows, getOpenWins, restoreWin,
  closeWinById, type WinRec
} from './windowManager';
import { closeTopFolder, closeAllFolders } from './desktop';
import { icon } from '../core/icons';

/**
 * 手机版系统导航：底部三键（返回 / 主页 / 多任务）+ 全面屏手势
 * - 左边缘右滑：返回
 * - 底部上滑：回桌面（主页）
 * - 底部上滑停顿：多任务
 * 仅在触屏/窄屏显示（由 CSS 控制）。
 */
let recentsEl: HTMLElement;

export function initMobileNav() {
  const bar = document.createElement('div');
  bar.id = 'mobile-nav';
  bar.innerHTML = `
    <button class="nav-btn" data-nav="back" aria-label="返回">${icon('back')}</button>
    <button class="nav-btn" data-nav="home" aria-label="主页">${icon('home')}</button>
    <button class="nav-btn" data-nav="recents" aria-label="多任务">${icon('recents')}</button>`;
  document.body.appendChild(bar);

  recentsEl = document.createElement('div');
  recentsEl.id = 'recents-view';
  recentsEl.innerHTML = `
    <div class="recents-head"><span>最近应用</span><button id="recents-clear">全部关闭</button></div>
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
  if (closeTopFolder()) return;
  // 已在桌面顶层：回到锁屏
  bus.emit(EVT.LOCK_OPEN);
}

export function doHome() {
  closeRecents();
  closeAllWindows();
  closeAllFolders();
}

function toggleRecents() {
  if (recentsEl.classList.contains('active')) closeRecents();
  else { renderRecents(); recentsEl.classList.add('active'); }
}
function closeRecents() { recentsEl?.classList.remove('active'); }

function renderRecents() {
  const list = document.getElementById('recents-list');
  if (!list) return;
  const wins: WinRec[] = getOpenWins();
  list.innerHTML = '';
  if (!wins.length) { list.innerHTML = '<div class="recents-empty">暂无运行中的应用</div>'; return; }
  wins.forEach(w => {
    const card = document.createElement('div');
    card.className = 'recents-card';
    card.innerHTML = `
      <div class="rc-icon" style="background:${w.tool.color || '#3b82f6'}">${(w.tool.mark || 'APP').slice(0, 4)}</div>
      <div class="rc-name">${w.tool.name}</div>`;
    card.addEventListener('click', () => { restoreWin(w.id); closeRecents(); });
    let sy = 0;
    card.addEventListener('touchstart', (e) => { sy = e.touches[0].clientY; }, { passive: true });
    card.addEventListener('touchend', (e) => {
      if (sy - e.changedTouches[0].clientY > 60) { closeWinById(w.id); renderRecents(); }
    }, { passive: true });
    list.appendChild(card);
  });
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
    const dx = t.clientX - sx;
    const dy = t.clientY - sy;
    const dt = Date.now() - st;
    if (sx <= EDGE && dx > 70 && Math.abs(dy) < 90) { doBack(); return; }
    if (sy >= window.innerHeight - 34 && dy < -80 && Math.abs(dx) < 110) {
      if (dt > 320) { renderRecents(); recentsEl.classList.add('active'); }
      else doHome();
    }
  }, { passive: true });
}
