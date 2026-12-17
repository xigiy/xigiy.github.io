import { bus, EVT } from '../core/bus';
import { SYSTEM_APPS } from '../apps/registry';

export function initTopbar() {
  const bar = document.createElement('div');
  bar.id = 'topbar';
  bar.innerHTML = `
    <div class="tb-left">
      <span class="tb-logo">◈ VoidWaveOS</span>
      <div class="tb-menu"><span>Activities</span></div>
    </div>
    <div class="tb-right">
      <span class="tb-item" id="tb-fm" title="文件管理器">📁</span>
      <span class="tb-item" id="tb-set" title="设置">⚙</span>
      <span class="tb-item" id="tb-lock" title="锁屏">🔒</span>
      <span class="tb-item" id="tb-clock">00:00</span>
      <span class="tb-item"><span class="tb-status-dot"></span> ONLINE</span>
    </div>`;
  document.body.insertBefore(bar, document.body.firstChild);

  const tick = () => { (bar.querySelector('#tb-clock') as HTMLElement).textContent = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }); };
  setInterval(tick, 1000); tick();

  bar.querySelector('#tb-fm')!.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[1]));
  bar.querySelector('#tb-set')!.addEventListener('click', () => bus.emit(EVT.OPEN_APP, SYSTEM_APPS[0]));
  bar.querySelector('#tb-lock')!.addEventListener('click', () => bus.emit(EVT.LOCK_OPEN));
}
