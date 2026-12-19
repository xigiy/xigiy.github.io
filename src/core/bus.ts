type Handler = (payload?: any) => void;

class EventBus {
  private map = new Map<string, Set<Handler>>();
  on(evt: string, fn: Handler) {
    if (!this.map.has(evt)) this.map.set(evt, new Set());
    this.map.get(evt)!.add(fn);
    return () => this.off(evt, fn);
  }
  off(evt: string, fn: Handler) { this.map.get(evt)?.delete(fn); }
  emit(evt: string, payload?: any) { this.map.get(evt)?.forEach(fn => fn(payload)); }
}

export const bus = new EventBus();

export const EVT = {
  OPEN_APP: 'open-app',
  THEME_CHANGED: 'theme-changed',
  FS_CHANGED: 'fs-changed',
  TOAST: 'toast',
  LOCK_OPEN: 'lock-open',
  WEATHER: 'weather'
};
