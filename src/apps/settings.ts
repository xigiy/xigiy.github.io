import type { ThemeName } from '../core/types';
import { store, applyPrefs, setUserTheme, DEFAULT_PREFS, type Prefs } from '../core/store';
import { bus, EVT } from '../core/bus';
import { toast } from './helpers';
import { icon } from '../core/icons';
import * as opfs from '../core/opfs';
import { TOOLS } from '../data/tools';
import { loadWeatherConfig, saveWeatherConfig, refreshWeather, type WeatherConfig } from '../core/weather';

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
        <button data-sec="wallpaper">${icon('image')} 壁纸</button>
        <button data-sec="motion">${icon('recents')} 动画与性能</button>
        <button data-sec="detail">${icon('grid')} 界面细节</button>
        <button data-sec="system">${icon('app')} 系统行为</button>
        <button data-sec="storage">${icon('filemanager')} 存储</button>
        <button data-sec="weather">${icon('sun')} 天气</button>
        <button data-sec="about">${icon('info')} 关于</button>
      </div>
      <div class="settings-content" id="set-content"></div>
    </div>`;
  const content = el.querySelector('#set-content') as HTMLElement;
  const prefs = () => store.getPrefs();
  const update = (p: Partial<Prefs>) => { store.setPref(p); applyPrefs(); };
  const row = (label: string, sub: string, ctrl: string) => `
    <div class="settings-row"><div><b>${label}</b><small>${sub}</small></div>${ctrl}</div>`;
  const toggle = (key: keyof Prefs, on: boolean) => `<div class="switch ${on ? 'on' : ''}" data-toggle="${key}"><i></i></div>`;
  const range = (key: keyof Prefs, val: number, min: number, max: number, step: number) =>
    `<input type="range" class="set-range" data-range="${key}" min="${min}" max="${max}" step="${step}" value="${val}"><span class="set-val" data-val="${key}">${val}</span>`;
  const select = (key: keyof Prefs, val: string, opts: [string, string][]) =>
    `<select class="set-select" data-select="${key}">${opts.map(([v, l]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${l}</option>`).join('')}</select>`;

  const bindControls = () => {
    content.querySelectorAll('[data-toggle]').forEach(t => t.addEventListener('click', () => {
      const key = (t as HTMLElement).dataset.toggle as keyof Prefs;
      update({ [key]: !prefs()[key] } as any);
      t.classList.toggle('on');
    }));
    content.querySelectorAll('[data-range]').forEach(r => r.addEventListener('input', () => {
      const key = (r as HTMLElement).dataset.range as keyof Prefs;
      const val = parseFloat((r as HTMLInputElement).value);
      update({ [key]: val } as any);
      const label = content.querySelector(`[data-val="${key}"]`);
      if (label) label.textContent = String(val);
    }));
    content.querySelectorAll('[data-select]').forEach(s => s.addEventListener('change', () => {
      const key = (s as HTMLElement).dataset.select as keyof Prefs;
      update({ [key]: (s as HTMLSelectElement).value } as any);
    }));
  };

  const appearance = () => {
    const p = prefs();
    content.innerHTML = `
      <h3>外观 / Appearance</h3>
      <p class="desc">原站主题风格原样保留，仅系统界面语言改变。</p>
      <div class="theme-list">
        ${THEMES.map(t => `<div class="theme-card ${store.getTheme() === t.name ? 'active' : ''}" data-theme="${t.name}">
          <div class="theme-swatch" style="background:linear-gradient(135deg, ${t.colors[0]} 0 40%, ${t.colors[1]} 40% 75%, ${t.colors[2]} 75% 100%)"></div>
          <div class="t-name">${t.name}</div><div class="t-desc">${t.desc}</div>
        </div>`).join('')}
      </div>
      <h3 style="margin-top:22px">字体缩放</h3>
      ${row('界面字体大小', '整体 UI 文字缩放', range('fontScale', p.fontScale, 0.85, 1.2, 0.05))}`;
    content.querySelectorAll('.theme-card').forEach(card => card.addEventListener('click', () => {
      const name = (card as HTMLElement).dataset.theme as ThemeName;
      setUserTheme(name); bus.emit(EVT.THEME_CHANGED, { theme: name });
      content.querySelectorAll('.theme-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active'); toast('已切换主题：' + name);
    }));
    bindControls();
  };

  const wallpaper = () => {
    const p = prefs();
    content.innerHTML = `
      <h3>壁纸 / Wallpaper</h3>
      <p class="desc">选择桌面背景样式，立即生效。</p>
      ${row('背景样式', '网格 / 纯色 / 渐变 / 星空', select('wallpaper', p.wallpaper, [['grid','网格'],['solid','纯色'],['gradient','渐变'],['stars','星空']]))}
      ${row('星空动画', '桌面漂浮粒子', toggle('starfield', p.starfield))}
      ${row('粒子数量', '星空粒子密度', range('particles', p.particles, 0, 120, 10))}`;
    bindControls();
  };

  const motion = () => {
    const p = prefs();
    content.innerHTML = `
      <h3>动画与性能 / Motion</h3>
      <p class="desc">控制动效强度，照顾低性能设备或晕动敏感。</p>
      ${row('无动画模式', '关闭所有动画与过渡', toggle('noAnim', p.noAnim))}
      ${row('动画速度', '数值越大越快', range('animSpeed', p.animSpeed, 0.4, 1.6, 0.1))}
      <div class="settings-note">不使用无动画模式时，图标入场、窗口开启、锁屏与多任务均有编排动画。动画库离线时自动降级为基础过渡。</div>`;
    bindControls();
  };

  const detail = () => {
    const p = prefs();
    content.innerHTML = `
      <h3>界面细节 / Details</h3>
      <p class="desc">调整图标、圆角与桌面元素。</p>
      ${row('图标尺寸', '应用图标缩放', range('iconSize', p.iconSize, 0.8, 1.3, 0.05))}
      ${row('圆角大小', '窗口与卡片圆角', range('radius', p.radius, 0, 20, 2))}
      ${row('显示桌面小组件', '隐藏后桌面更清爽', toggle('showWidgets', p.showWidgets))}
      ${row('最近使用数量', '常用区显示的应用数', range('recentCount', p.recentCount, 0, 6, 1))}`;
    bindControls();
  };

  const system = () => {
    const p = prefs();
    content.innerHTML = `
      <h3>系统行为 / System</h3>
      <p class="desc">启动、锁屏与数据管理。</p>
      ${row('启动时显示锁屏', '进入网站先经过锁屏', toggle('lockEnabled', p.lockEnabled))}
      ${row('默认打开', '启动后进入的页面', select('defaultOpen', p.defaultOpen, [['desktop','桌面'],['lock','锁屏'],['files','文件管理器']]))}
      ${row('自动锁屏', '无操作分钟后锁屏，0 为关闭', range('autoLock', p.autoLock, 0, 30, 1))}
      <div class="settings-row"><div><b>清除使用记录</b><small>重置“最近使用”统计</small></div><button class="btn btn-outline btn-sm" id="set-clear-hits">清除</button></div>
      <div class="settings-row"><div><b>恢复默认偏好</b><small>所有设置恢复默认值，不影响主题与文件</small></div><button class="btn btn-outline btn-sm" id="set-reset-prefs">恢复</button></div>`;
    bindControls();
    content.querySelector('#set-clear-hits')!.addEventListener('click', () => { store.clearClicks(); toast('已清除使用记录'); });
    content.querySelector('#set-reset-prefs')!.addEventListener('click', () => {
      if (!confirm('恢复所有偏好为默认值？')) return;
      store.setPref({ ...DEFAULT_PREFS }); applyPrefs(); system(); toast('已恢复默认偏好');
    });
  };

  const storage = () => {
    content.innerHTML = `
      <h3>存储 / Storage</h3>
      <p class="desc">虚拟文件系统使用浏览器 OPFS，数据仅存于本机。</p>
      <div class="settings-row"><div><b>存储模式</b><small>OPFS 持久化 / 内存临时</small></div><b>${opfs.isPersistent() ? 'OPFS 持久化' : '内存临时'}</b></div>
      <div style="margin-top:16px"><button class="btn" id="set-open-fm">打开文件管理器</button></div>`;
    content.querySelector('#set-open-fm')!.addEventListener('click', () => bus.emit(EVT.OPEN_APP, { inlineType: 'filemanager' }));
  };

  const weather = () => {
    const wc = loadWeatherConfig();
    content.innerHTML = `
      <h3>天气 / Weather</h3>
      <p class="desc">主屏天气组件的数据来源。可填自己的 API；默认提供免密钥的 Open-Meteo。</p>
      <div class="settings-row"><div><b>数据来源</b><small>Open-Meteo 免密钥 / 自定义 API / 关闭</small></div>
        <select class="set-select" id="w-provider">
          <option value="none" ${wc.provider === 'none' ? 'selected' : ''}>关闭</option>
          <option value="open-meteo" ${wc.provider === 'open-meteo' ? 'selected' : ''}>Open-Meteo（免密钥）</option>
          <option value="custom" ${wc.provider === 'custom' ? 'selected' : ''}>自定义 API</option>
        </select>
      </div>
      <div class="ws-form" style="margin-top:12px">
        <label>城市名（Open-Meteo 用）<input class="inline-input" id="w-city" value="${wc.city}" placeholder="如：北京 / Shanghai"></label>
        <div id="w-custom" style="display:${wc.provider === 'custom' ? '' : 'none'};flex-direction:column;gap:8px">
          <label>API 地址（可用 {city} 占位）<input class="inline-input" id="w-url" value="${wc.apiUrl}" placeholder="https://api.xxx.com/weather?q={city}&key=..."></label>
          <label>温度字段路径<input class="inline-input" id="w-temp" value="${wc.tempPath}" placeholder="如 main.temp 或 current.temperature_2m"></label>
          <label>天气码字段路径（可选）<input class="inline-input" id="w-code" value="${wc.codePath}" placeholder="如 weather.0.id"></label>
        </div>
        <label>温度单位<select class="inline-input" id="w-unit"><option value="c" ${wc.unit === 'c' ? 'selected' : ''}>摄氏度 °C</option><option value="f" ${wc.unit === 'f' ? 'selected' : ''}>华氏度 °F</option></select></label>
        <div class="inline-btn-row">
          <button class="btn btn-sm" id="w-save">保存并测试</button>
        </div>
        <div id="w-result" style="font-size:.74rem;opacity:.7"></div>
      </div>
      <div class="settings-note">自定义 API 需返回 JSON，并填写温度字段路径（支持 a.b.c 形式）。Open-Meteo 无需密钥，只需城市名。数据仅在本机浏览器获取。</div>`;
    const provider = content.querySelector('#w-provider') as HTMLSelectElement;
    const toggleCustom = () => {
      (content.querySelector('#w-custom') as HTMLElement).style.display = provider.value === 'custom' ? 'flex' : 'none';
    };
    provider.addEventListener('change', toggleCustom); toggleCustom();
    content.querySelector('#w-save')!.addEventListener('click', async () => {
      const cfg: WeatherConfig = {
        provider: provider.value as WeatherConfig['provider'],
        city: (content.querySelector('#w-city') as HTMLInputElement).value.trim(),
        apiUrl: (content.querySelector('#w-url') as HTMLInputElement)?.value.trim() || '',
        tempPath: (content.querySelector('#w-temp') as HTMLInputElement)?.value.trim() || '',
        codePath: (content.querySelector('#w-code') as HTMLInputElement)?.value.trim() || '',
        unit: (content.querySelector('#w-unit') as HTMLSelectElement).value as 'c' | 'f'
      };
      saveWeatherConfig(cfg);
      const result = content.querySelector('#w-result') as HTMLElement;
      result.textContent = '正在获取...';
      const data = await refreshWeather();
      result.textContent = data ? `成功：${data.city || cfg.city} ${data.temp}° ${data.desc || ''}` : '获取失败（检查配置或网络），组件将显示 --°';
      toast(data ? '天气已更新' : '天气获取失败', data ? 'info' : 'error');
    });
  };

  const about = () => {
    content.innerHTML = `
      <h3>关于 / About</h3>
      <p class="desc">VoidWaveOS 网络版 · Starfield Technology</p>
      <div class="about-text">
        <p>本站源代码依据 MIT 许可证开源。这是一个"长得像系统"的纯前端网页：工具作为应用图标，分类作为文件夹，主题在设置中统一切换。</p>
        <p style="margin-top:12px">第三方内容版权归各自所有者，不在 MIT 许可证范围内。详见仓库 DISCLAIMER.md。</p>
      </div>
      <div class="settings-row"><div><b>系统版本</b><small>${VERSION}</small></div></div>
      <div class="settings-row"><div><b>应用总数</b><small>内置 + 系统应用</small></div><b>${TOOLS.length + 3}</b></div>
      <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap">
        <a class="btn btn-outline" href="https://github.com/xigiy" target="_blank">GitHub</a>
        <a class="btn btn-outline" href="mailto:xigiyzxx@163.com">联系</a>
      </div>`;
  };

  const sections: Record<string, () => void> = { appearance, wallpaper, motion, detail, system, storage, weather, about };
  el.querySelectorAll('.settings-nav button').forEach(btn => btn.addEventListener('click', () => {
    el.querySelectorAll('.settings-nav button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    sections[(btn as HTMLElement).dataset.sec!]?.();
  }));
  appearance();
}
