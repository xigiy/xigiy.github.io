import { bus, EVT } from '../core/bus';

export function toast(msg: string, type = 'info') {
  bus.emit(EVT.TOAST, { msg, type });
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast('已复制到剪贴板');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('已复制'); } catch { toast('复制失败', 'error'); }
    ta.remove();
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(text: string, filename: string, mime = 'text/plain;charset=utf-8') {
  downloadBlob(new Blob([text], { type: mime }), filename);
}

/** 动态加载 CDN 库，带缓存 */
const libCache = new Map<string, Promise<void>>();
export function ensureLib(name: 'QRCode' | 'JsBarcode' | 'jsQR' | 'THREE'): Promise<void> {
  if ((window as any)[name]) return Promise.resolve();
  if (libCache.has(name)) return libCache.get(name)!;
  const urls: Record<string, string> = {
    QRCode: 'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js',
    JsBarcode: 'https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js',
    jsQR: 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js',
    THREE: 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js'
  };
  const p = new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = urls[name];
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('load fail'));
    document.head.appendChild(s);
  });
  libCache.set(name, p);
  return p;
}

/** 构造一个带标题的工具 UI 骨架 */
export function toolShell(title: string, desc: string, bodyHTML: string): string {
  return `<div class="tool-intro"><b>${title}</b> — ${desc}</div>${bodyHTML}`;
}
