import './styles/themes.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/mobile.css';

import { store, applyTheme, applyPrefs } from './core/store';
import { bus, EVT } from './core/bus';
import { initEffects } from './fx/effects';
import { loadAnime } from './fx/anim';
import { initTopbar } from './shell/topbar';
import { initLockscreen, showLockscreen, updateLockTheme } from './shell/lockscreen';
import { initDesktop, closeTopFolder, closeAllFolders } from './shell/desktop';
import { initMobile, mobileCloseTop, mobileGoHome } from './shell/mobile';
import { initWindowManager, openApp } from './shell/windowManager';
import { initMobileNav } from './shell/mobileNav';
import { SYSTEM_APPS } from './apps/registry';

/** 启动动画 */
function runBoot(): Promise<void> {
  return new Promise(resolve => {
    const boot = document.createElement('div');
    boot.id = 'boot';
    boot.innerHTML = `
      <div class="boot-terminal">
        <div class="boot-log" id="boot-log"></div>
        <div class="boot-center">
          <div class="boot-progress-wrap"><div class="boot-progress-bar" id="boot-bar"></div></div>
          <div class="boot-title">VoidWaveOS</div>
          <div class="boot-version">4.0.10 - 000020 - NET.ver-bd75414</div>
        </div>
      </div>`;
    document.body.appendChild(boot);

    const logs = [
      '[ OK ] 初始化 VoidWaveOS 内核...',
      '[ OK ] 挂载虚拟文件系统 (OPFS)...',
      '[ OK ] 载入主题引擎...',
      '[ OK ] 注册 30 个系统应用...',
      '[ OK ] 启动图形桌面环境...',
      '[ OK ] VOIDWAVE_READY'
    ];
    const logEl = boot.querySelector('#boot-log') as HTMLElement;
    const bar = boot.querySelector('#boot-bar') as HTMLElement;
    let i = 0;
    const step = () => {
      if (i < logs.length) {
        const line = document.createElement('div');
        line.className = 'log-line ' + (logs[i].includes('[ OK ]') ? 'log-ok' : '');
        const t = new Date().toLocaleTimeString('zh-CN', { hour12: false });
        line.innerHTML = `<span class="log-time">${t}</span>${logs[i]}`;
        logEl.appendChild(line);
        bar.style.transform = `scaleX(${(i + 1) / logs.length})`;
        i++;
        setTimeout(step, 140);
      } else {
        setTimeout(() => {
          boot.classList.add('done');
          setTimeout(() => { boot.remove(); resolve(); }, 600);
        }, 350);
      }
    };
    step();
  });
}

/** Toast 容器 */
function initToast() {
  const c = document.createElement('div');
  c.id = 'toast-container';
  c.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:100000;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none';
  document.body.appendChild(c);
  bus.on(EVT.TOAST, (p: any) => {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = p?.msg || '';
    if (p?.type === 'error') t.style.background = '#dc2626';
    c.appendChild(t);
    requestAnimationFrame(() => { t.style.opacity = '1'; t.style.transform = 'translateY(0)'; });
    setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateY(10px)'; setTimeout(() => t.remove(), 300); }, 2200);
  });
}

/** 快捷键 */
function initShortcuts() {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const wins = document.querySelectorAll('.app-window');
      wins.forEach(w => {
        if (w.classList.contains('closing')) return;
        (w as HTMLElement).style.opacity = '0';
        setTimeout(() => w.remove(), 10);
      });
    }
    if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
      // 帮助：打开设置
      bus.emit(EVT.OPEN_APP, SYSTEM_APPS[0]);
    }
  });
}

async function main() {
  // 主题与偏好
  const urlParams = new URLSearchParams(location.search);
  const themeParam = urlParams.get('theme');
  if (themeParam) applyTheme(themeParam as any);
  else applyTheme(store.getTheme());
  applyPrefs();
  if (urlParams.get('noanim') === '1') document.body.classList.add('no-anim');

  // 提前并行加载动画库（离线自动降级）
  loadAnime();

  initToast();
  initEffects();
  initTopbar();

  const osRoot = document.getElementById('os-root')!;
  // 视口分流：手机用独立 shell，桌面保持原样；?mobile=1 / ?desk=1 可强制预览
  const forceMobile = urlParams.get('mobile') === '1';
  const forceDesktop = urlParams.get('desk') === '1';
  const mobile = forceMobile || (!forceDesktop && window.innerWidth < 768);
  document.body.classList.add(mobile ? 'shell-mobile' : 'shell-desktop');

  if (mobile) initMobile(osRoot);
  else initDesktop(osRoot);
  initWindowManager();       // 依赖上面创建的 #window-layer
  initMobileNav({            // 导航注入当前 shell 的返回/主页实现
    closeTopFolder: mobile ? mobileCloseTop : closeTopFolder,
    closeAllFolders: mobile ? mobileGoHome : closeAllFolders
  });
  initLockscreen();

  // 事件总线
  bus.on(EVT.OPEN_APP, (tool: any) => { if (tool) openApp(tool); });
  bus.on(EVT.LOCK_OPEN, () => showLockscreen(true));
  bus.on(EVT.THEME_CHANGED, ({ theme }: any) => {
    applyTheme(theme);
    updateLockTheme(theme);
  });

  initShortcuts();

  await runBoot();
  // ?desk=1 直接进入桌面（便于预览/调试）；?lock=1 强制锁屏
  const params = new URLSearchParams(location.search);
  const prefs = store.getPrefs();
  if (params.get('desk') === '1') {
    // 跳过锁屏
  } else if (params.get('lock') === '1' || (prefs.lockEnabled && prefs.defaultOpen === 'lock')) {
    showLockscreen(true);
  } else if (prefs.defaultOpen === 'files') {
    const { findToolByInlineType } = await import('./apps/registry');
    const tool = findToolByInlineType('filemanager');
    if (tool) setTimeout(() => openApp(tool), 200);
  }
  // 自动锁屏
  if (prefs.autoLock > 0) {
    let timer = setTimeout(() => showLockscreen(true), prefs.autoLock * 60000);
    const reset = () => { clearTimeout(timer); timer = setTimeout(() => showLockscreen(true), prefs.autoLock * 60000); };
    ['pointerdown', 'keydown'].forEach(e => window.addEventListener(e, reset, { passive: true }));
  }
  // ?app=<inlineType> 自动打开某应用（调试预览用）
  const appParam = params.get('app');
  if (appParam) {
    const { findToolByInlineType } = await import('./apps/registry');
    const { TOOLS } = await import('./data/tools');
    const tool = findToolByInlineType(appParam) || TOOLS.find(t => t.inlineType === appParam);
    if (tool) setTimeout(() => openApp(tool), 200);
  }
}

main();
