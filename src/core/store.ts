import type { ThemeName } from './types';

const KEY_THEME = 'vwos_theme';
const KEY_NOANIM = 'vwos_noanim';
const KEY_LOCK = 'vwos_lock_enabled';
const KEY_CLICKS = 'vwos_clicks';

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

export const store = {
  getTheme(): ThemeName { return get<ThemeName>(KEY_THEME, '通用工具'); },
  setTheme(t: ThemeName) { set(KEY_THEME, t); },
  getNoAnim(): boolean { return get<boolean>(KEY_NOANIM, false); },
  setNoAnim(v: boolean) { set(KEY_NOANIM, v); },
  getLockEnabled(): boolean { return get<boolean>(KEY_LOCK, true); },
  setLockEnabled(v: boolean) { set(KEY_LOCK, v); },
  getClicks(): Record<string, number> { return get<Record<string, number>>(KEY_CLICKS, {}); },
  recordClick(name: string) {
    const c = this.getClicks();
    c[name] = (c[name] || 0) + 1;
    set(KEY_CLICKS, c);
  },
  getHotTools(n = 4): string[] {
    return Object.entries(this.getClicks()).sort((a, b) => Number(b[1]) - Number(a[1])).slice(0, n).map(([k]) => k);
  }
};

/** 应用主题到 body，并同步壁纸/动画状态 */
export function applyTheme(theme: ThemeName) {
  document.body.setAttribute('data-theme', theme);
  store.setTheme(theme);
}
