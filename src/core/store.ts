import type { ThemeName } from './types';

const KEY_THEME = 'vwos_theme';
const KEY_CLICKS = 'vwos_clicks';
const KEY_PREFS = 'vwos_prefs';

function get<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}
function set(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}

/** 所有系统偏好（壁纸/动画/外观/行为）集中持久化 */
export interface Prefs {
  wallpaper: 'grid' | 'solid' | 'gradient' | 'stars';   // 桌面壁纸
  starfield: boolean;        // 星空动画
  noAnim: boolean;           // 无动画模式
  animSpeed: number;         // 动画强度 0.4~1.6
  particles: number;         // 粒子数量 0~120
  iconSize: number;          // 图标尺寸 0.8~1.3
  radius: number;            // 圆角 0~20
  fontScale: number;         // 字体缩放 0.85~1.2
  showWidgets: boolean;      // 显示桌面小组件
  recentCount: number;       // 常用/最近显示数量
  defaultOpen: 'desktop' | 'lock' | 'files'; // 启动默认页
  lockEnabled: boolean;      // 锁屏开关
  autoLock: number;          // 自动锁屏分钟，0=关闭
}

export const DEFAULT_PREFS: Prefs = {
  wallpaper: 'grid',
  starfield: true,
  noAnim: false,
  animSpeed: 1,
  particles: 60,
  iconSize: 1,
  radius: 12,
  fontScale: 1,
  showWidgets: true,
  recentCount: 3,
  defaultOpen: 'desktop',
  lockEnabled: true,
  autoLock: 0
};

function getPrefs(): Prefs { return { ...DEFAULT_PREFS, ...get<Partial<Prefs>>(KEY_PREFS, {}) }; }
function setPref(p: Partial<Prefs>) { set(KEY_PREFS, { ...getPrefs(), ...p }); }

export const store = {
  getTheme(): ThemeName { return get<ThemeName>(KEY_THEME, '通用工具'); },
  setTheme(t: ThemeName) { set(KEY_THEME, t); },

  // 兼容旧接口的动画/锁屏读写
  getNoAnim(): boolean { return getPrefs().noAnim; },
  setNoAnim(v: boolean) { setPref({ noAnim: v }); },
  getLockEnabled(): boolean { return getPrefs().lockEnabled; },
  setLockEnabled(v: boolean) { setPref({ lockEnabled: v }); },

  getPrefs,
  setPref,

  getClicks(): Record<string, number> { return get<Record<string, number>>(KEY_CLICKS, {}); },
  recordClick(name: string) {
    const c = this.getClicks();
    c[name] = (c[name] || 0) + 1;
    set(KEY_CLICKS, c);
  },
  getHotTools(n = 4): string[] {
    return Object.entries(this.getClicks()).sort((a, b) => Number(b[1]) - Number(a[1])).slice(0, n).map(([k]) => k);
  },
  clearClicks() { localStorage.removeItem(KEY_CLICKS); }
};

/** 仅把主题应用到界面（不改用户偏好） */
export function applyTheme(theme: ThemeName) {
  document.body.setAttribute('data-theme', theme);
}

/** 用户在设置里改主题：应用到界面并持久化 */
export function setUserTheme(theme: ThemeName) {
  applyTheme(theme);
  store.setTheme(theme);
}

/** 把所有偏好应用到 body（CSS 变量 + class） */
export function applyPrefs(p: Prefs = store.getPrefs()) {
  const b = document.body;
  b.classList.toggle('no-anim', p.noAnim);
  b.style.setProperty('--anim-scale', String(p.animSpeed));
  b.style.setProperty('--icon-scale', String(p.iconSize));
  b.style.setProperty('--ui-radius', p.radius + 'px');
  b.style.setProperty('--font-scale', String(p.fontScale));
  b.setAttribute('data-wallpaper', p.wallpaper);
  b.classList.toggle('hide-widgets', !p.showWidgets);
  const canvas = document.getElementById('three-canvas') as HTMLElement | null;
  if (canvas) canvas.style.opacity = p.starfield ? '' : '0';
}
