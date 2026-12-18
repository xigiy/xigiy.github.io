import { store } from '../core/store';
import { bus, EVT } from '../core/bus';
import { icon } from '../core/icons';

let lockEl: HTMLElement;

export function initLockscreen() {
  lockEl = document.createElement('div');
  lockEl.id = 'lockscreen';
  lockEl.innerHTML = `
    <div class="lock-grid-area"></div>
    <div class="lock-panel">
      <div class="lock-time" id="lk-time">00:00</div>
      <div class="lock-date" id="lk-date"></div>
      <div class="lock-misc">
        <div class="lock-line">VoidWaveOS · 原生系统网络版</div>
        <div>4.0.10 — NET.ver</div>
      </div>
      <div class="lock-user" id="lk-user">
        <div class="lock-avatar">${icon('user')}</div>
        <div>
          <div class="lock-user-name">默认用户</div>
          <div class="lock-user-hint">点击登录 · 无需密码</div>
        </div>
      </div>
    </div>
    <button class="lock-settings" id="lk-settings" title="设置">${icon('settings')}</button>
    <div class="lock-hint"><span class="pulse-dot"></span> 点击用户头像或按任意键进入系统</div>`;
  document.body.appendChild(lockEl);

  const tick = () => {
    const now = new Date();
    (lockEl.querySelector('#lk-time') as HTMLElement).textContent = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
    (lockEl.querySelector('#lk-date') as HTMLElement).textContent = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  };
  setInterval(tick, 1000); tick();

  lockEl.querySelector('#lk-user')!.addEventListener('click', () => unlock());
  lockEl.querySelector('#lk-settings')!.addEventListener('click', (e) => { e.stopPropagation(); unlock(true); });
}

export function showLockscreen(force = false) {
  if (!force && !store.getLockEnabled()) return;
  lockEl.classList.add('active');
  const onKey = (e: KeyboardEvent) => {
    if (lockEl.classList.contains('active')) { unlock(); window.removeEventListener('keydown', onKey); }
  };
  window.addEventListener('keydown', onKey, { once: false });
}

function unlock(openSettings = false) {
  lockEl.classList.remove('active');
  if (openSettings) bus.emit(EVT.OPEN_APP, { inlineType: 'settings', name: '设置', mark: 'SET', badge: '系统', color: '#64748b', status: 'inline', category: '通用工具' });
}

export function isLockVisible() { return lockEl?.classList.contains('active'); }
