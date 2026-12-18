import type { ThemeName } from '../core/types';
import { store, applyTheme, setUserTheme } from '../core/store';
import { bus, EVT } from '../core/bus';
import { toast } from './helpers';
import { icon } from '../core/icons';
import * as opfs from '../core/opfs';
import { TOOLS } from '../data/tools';

const THEMES: { name: ThemeName; desc: string; colors: string[] }[] = [
  { name: '通用工具', desc: '白色 · 默认', colors: ['#fafafa', '#111111', '#71717a'] },
  { name: 'v/s', desc: '黑白点阵', colors: ['#000000', '#ffffff', '#a1a1aa'] },
  { name: 'LXH', desc: '罗小黑 · 绿', colors: ['#F4F6F0', '#2C3520', '#9EB26A'] },
  { name: 'MC', desc: '我的世界', colors: ['#24301c', '#e8dcc4', '#5a4632'] },
  { name: '中V', desc: 'VOCALOID · 蓝', colors: ['#f0f9ff', '#0c4a6e', '#38bdf8'] },
  { name: '原创外链', desc: '紫色', colors: ['#2b1b4d', '#ffffff', '#c9bcf0'] }
];

const VERSION = '4.0.10 - 000020 - NET.ver-bd75414';

export function mountSettings(el: HTMLElement) {
  el.innerHTML = `
    <div class="settings-layout">
      <div class="settings-nav">
        <button data-sec="appearance" class="active">${icon('edit')} 外观</button>
        <button data-sec="system">${icon('app')} 系统</button>
        <button data-sec="storage">${icon('filemanager')} 存储</button>
        <button data-sec="about">${icon('info')} 关于</button>
      </div>
      <div class="settings-content" id="set-content"></div>
    </div>`;
  const content = el.querySelector('#set-content') as HTMLElement;

  const renderAppearance = () => {
    content.innerHTML = `
      <h3>外观 / Appearance</h3>
      <p class="desc">选择系统主题。原站主题风格原样保留，仅系统界面语言改变。</p>
      <div class="theme-list" id="theme-list">
        ${THEMES.map(t => `
          <div class="theme-card ${store.getTheme() === t.name ? 'active' : ''}" data-theme="${t.name}">
            <div class="theme-swatch" style="background:linear-gradient(135deg, ${t.colors[0]} 0 40%, ${t.colors[1]} 40% 75%, ${t.colors[2]} 75% 100%)"></div>
            <div class="t-name">${t.name}</div>
            <div class="t-desc">${t.desc}</div>
          </div>`).join('')}
      </div>
      <div style="margin-top:22px">
        <h3>动效与锁屏</h3>
        <p class="desc">系统行为的偏好设置。</p>
        <div class="settings-row"><span>无动画模式</span><div class="switch ${store.getNoAnim() ? 'on' : ''}" id="sw-anim"><i></i></div></div>
        <div class="settings-row"><span>启动时显示锁屏</span><div class="switch ${store.getLockEnabled() ? 'on' : ''}" id="sw-lock"><i></i></div></div>
      </div>`;
    content.querySelectorAll('.theme-card').forEach(card => {
      card.addEventListener('click', () => {
        const name = (card as HTMLElement).dataset.theme as ThemeName;
        setUserTheme(name);
        bus.emit(EVT.THEME_CHANGED, { theme: name });
        content.querySelectorAll('.theme-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        toast('已切换主题：' + name);
      });
    });
    const swAnim = content.querySelector('#sw-anim') as HTMLElement;
    swAnim.addEventListener('click', () => {
      const v = !store.getNoAnim(); store.setNoAnim(v);
      swAnim.classList.toggle('on', v);
      document.body.classList.toggle('no-anim', v);
    });
    const swLock = content.querySelector('#sw-lock') as HTMLElement;
    swLock.addEventListener('click', () => {
      const v = !store.getLockEnabled(); store.setLockEnabled(v);
      swLock.classList.toggle('on', v);
    });
  };

  const renderSystem = () => {
    content.innerHTML = `
      <h3>系统信息 / System</h3>
      <p class="desc">原生物通用操作系统 · 网络版</p>
      <div class="settings-row"><span>系统版本</span><b>${VERSION}</b></div>
      <div class="settings-row"><span>界面族</span><b>origin（传统屏幕）</b></div>
      <div class="settings-row"><span>运行模式</span><b>纯前端 · 本地运行</b></div>
      <div class="settings-row"><span>开源协议</span><b>MIT</b></div>
      <div class="settings-row"><span>应用总数</span><b>${TOOLS.length}</b></div>
      <div style="margin-top:18px"><h3>快捷键</h3>
        <p class="desc">/ 搜索 · ←↑→↓ 导航 · Enter 打开 · Esc 关闭 · ? 帮助</p>
      </div>`;
  };

  const renderStorage = () => {
    content.innerHTML = `
      <h3>存储 / Storage</h3>
      <p class="desc">虚拟文件系统使用浏览器 OPFS（源私有文件系统）。数据仅存于本机浏览器。</p>
      <div class="settings-row"><span>存储模式</span><b>${opfs.isPersistent() ? 'OPFS 持久化' : '内存临时'}</b></div>
      <div style="margin-top:16px"><button class="btn" id="set-open-fm">打开文件管理器</button></div>`;
    content.querySelector('#set-open-fm')!.addEventListener('click', () => {
      const tool = TOOLS.find(t => t.inlineType === 'filemanager') || {
        name: '文件管理器', mark: 'FILE', badge: '系统', category: '通用工具' as any,
        status: 'inline' as any, inlineType: 'filemanager', color: '#0ea5e9', url: '#', tagline: '', longDesc: ''
      };
      bus.emit(EVT.OPEN_APP, tool);
    });
  };

  const renderAbout = () => {
    content.innerHTML = `
      <h3>关于 / About</h3>
      <p class="desc">VoidWaveOS 网络版 · Starfield Technology</p>
      <div style="font-size:.84rem;line-height:1.8;opacity:.85">
        <p>本站源代码依据 MIT 许可证开源。这是一套"长得像系统"的纯前端网页：工具作为应用图标，分类作为文件夹，主题在设置中统一切换。</p>
        <p style="margin-top:12px">第三方内容版权归各自所有者，不在 MIT 许可证范围内。详见仓库 DISCLAIMER.md。</p>
      </div>
      <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap">
        <a class="btn btn-outline" href="https://github.com/xigiy" target="_blank">GitHub</a>
        <a class="btn btn-outline" href="mailto:xigiyzxx@163.com">联系</a>
      </div>`;
  };

  const sections: Record<string, () => void> = {
    appearance: renderAppearance, system: renderSystem, storage: renderStorage, about: renderAbout
  };
  el.querySelectorAll('.settings-nav button').forEach(btn => {
    btn.addEventListener('click', () => {
      el.querySelectorAll('.settings-nav button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      sections[(btn as HTMLElement).dataset.sec!]?.();
    });
  });
  renderAppearance();
}
