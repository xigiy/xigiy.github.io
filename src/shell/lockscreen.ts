import { store } from '../core/store';
import { bus, EVT } from '../core/bus';
import { icon } from '../core/icons';
import { animateLockscreenIn } from '../fx/anim';
import type { ThemeName } from '../core/types';

let lockEl: HTMLElement;

const THEME_LABEL: Record<string, string> = {
  '通用工具': 'STANDARD', 'v/s': 'VIVID / STASIS', 'LXH': 'LUO XIAO HEI',
  'MC': 'MINECRAFT', '中V': 'VOCALOID', '原创外链': 'ORIGINAL'
};

export function initLockscreen() {
  lockEl = document.createElement('div');
  lockEl.id = 'lockscreen';
  lockEl.innerHTML = `
    <canvas id="lock-particles"></canvas>
    <div class="lock-grid-area"></div>
    <div class="lock-glow"></div>
    <div class="lock-panel">
      <div class="lock-top">
        <span class="lock-brand">VOIDWAVE<span class="lock-brand-dim">OS</span></span>
        <span class="lock-theme-tag" id="lk-theme-tag">STANDARD</span>
      </div>
      <div class="lock-clock-wrap">
        <div class="lock-time" id="lk-time">00:00</div>
        <div class="lock-date" id="lk-date"></div>
      </div>
      <div class="lock-misc">
        <div class="lock-line">${icon('shield')} 系统就绪 · 原生系统网络版</div>
        <div class="lock-line">${icon('code')} 4.0.10 — NET.ver</div>
      </div>
      <div class="lock-user" id="lk-user">
        <span class="lock-avatar">${icon('user')}</span>
        <span>
          <span class="lock-user-name">默认用户</span>
          <span class="lock-user-hint">点击登录 · 无需密码</span>
        </span>
        <span class="lock-user-arrow">${icon('back')}</span>
      </div>
    </div>
    <button class="lock-settings" id="lk-settings" title="设置">${icon('settings')}</button>
    <div class="lock-hint"><span class="pulse-dot"></span> 点击用户头像或按任意键进入系统</div>`;
  document.body.appendChild(lockEl);

  const tick = () => {
    const now = new Date();
    const t = lockEl.querySelector('#lk-time'); if (!t) return;
    t.textContent = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
    (lockEl.querySelector('#lk-date') as HTMLElement).textContent = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  };
  setInterval(tick, 1000); tick();

  lockEl.querySelector('#lk-user')!.addEventListener('click', () => unlock());
  lockEl.querySelector('#lk-settings')!.addEventListener('click', (e) => { e.stopPropagation(); unlock(true); });

  initParticles();
}

/** 锁屏主题跟随 body[data-theme] */
export function updateLockTheme(theme: ThemeName) {
  if (!lockEl) return;
  lockEl.setAttribute('data-theme', theme);
  const tag = lockEl.querySelector('#lk-theme-tag');
  if (tag) tag.textContent = THEME_LABEL[theme] || 'SYSTEM';
}

/** 粒子背景：轻量 canvas，颜色随主题 */
function initParticles() {
  const canvas = lockEl.querySelector('#lock-particles') as HTMLCanvasElement;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let w = 0, h = 0;
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.width = innerWidth * dpr; h = canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  addEventListener('resize', resize);
  const N = 60;
  const dots = Array.from({ length: N }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    r: Math.random() * 1.8 + .5, sp: Math.random() * .3 + .1, ph: Math.random() * 6.28
  }));
  const dark = () => ['v/s', 'MC', '原创外链'].includes(document.body.getAttribute('data-theme') || '');
  let raf = 0;
  const frame = () => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const dk = dark();
    for (const p of dots) {
      p.y -= p.sp; p.ph += .03;
      if (p.y < -5) { p.y = innerHeight + 5; p.x = Math.random() * innerWidth; }
      const a = .15 + .2 * (Math.sin(p.ph) + 1) / 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28);
      ctx.fillStyle = dk ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * .7})`;
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  };
  frame();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf); else frame();
  });
}

export function showLockscreen(force = false) {
  if (!force && !store.getLockEnabled()) return;
  // 以 body 当前主题为准（URL 参数 / 设置切换都会同步到 body）
  const current = (document.body.getAttribute('data-theme') as ThemeName) || store.getTheme();
  updateLockTheme(current);
  lockEl.classList.add('active');
  animateLockscreenIn(lockEl);
  const onKey = (e: KeyboardEvent) => {
    if (lockEl.classList.contains('active')) { unlock(); window.removeEventListener('keydown', onKey); }
  };
  window.addEventListener('keydown', onKey, { once: false });
}

function unlock(openSettings = false) {
  lockEl.classList.add('unlocking');
  setTimeout(() => {
    lockEl.classList.remove('active', 'unlocking');
    if (openSettings) bus.emit(EVT.OPEN_APP, { inlineType: 'settings', name: '设置', mark: 'SET', badge: '系统', color: '#64748b', status: 'inline', category: '通用工具' });
  }, 420);
}

export function isLockVisible() { return lockEl?.classList.contains('active'); }
