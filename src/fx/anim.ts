/**
 * 动画编排层 —— 基于 Anime.js（CDN），带无动画降级。
 * 只做"真实有用"的动效：入场、反馈、状态切换，不用炫技堆砌。
 */
import { store } from '../core/store';

let animeReady = false;
let loadPromise: Promise<void> | null = null;

export function loadAnime(): Promise<void> {
  if ((window as any).anime) { animeReady = true; return Promise.resolve(); }
  if (loadPromise) return loadPromise;
  loadPromise = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.min.js';
    s.onload = () => { animeReady = true; resolve(); };
    s.onerror = () => resolve(); // 离线降级：不加动画库
    document.head.appendChild(s);
  });
  return loadPromise;
}

function enabled(): boolean { return !store.getPrefs().noAnim && animeReady && !!(window as any).anime; }
function dur(ms: number): number { return Math.round(ms / store.getPrefs().animSpeed); }

/** 图标/卡片逐个入场（stagger） */
export function animateEntrance(els: HTMLElement | NodeListOf<HTMLElement>, opts: { translateY?: number; scale?: number; delay?: number } = {}) {
  if (!enabled()) return;
  const list = els instanceof NodeList ? Array.from(els) : [els];
  if (!list.length) return;
  const anime = (window as any).anime;
  anime({
    targets: list,
    translateY: [opts.translateY ?? 18, 0],
    scale: [opts.scale ?? 0.92, 1],
    opacity: [0, 1],
    delay: anime.stagger(38, { start: opts.delay ?? 0 }),
    duration: dur(480),
    easing: 'cubicBezier(0.2, 0.8, 0.2, 1)'
  });
}

/** 单个元素弹入反馈 */
export function animatePop(el: HTMLElement, scale = 1.06) {
  if (!enabled()) return;
  const anime = (window as any).anime;
  anime({ targets: el, scale: [1, scale, 1], duration: dur(280), easing: 'easeOutQuad' });
}

/** 窗口打开动效 */
export function animateWindowIn(el: HTMLElement) {
  if (!enabled()) return;
  const anime = (window as any).anime;
  anime({ targets: el, opacity: [0, 1], scale: [0.94, 1], translateY: [14, 0], duration: dur(260), easing: 'cubicBezier(0.2,0.8,0.2,1)' });
}

/** 数字滚动（时钟秒数/统计） */
export function animateNumber(el: HTMLElement, from: number, to: number) {
  if (!enabled()) return;
  const anime = (window as any).anime;
  const obj = { v: from };
  anime({ targets: obj, v: to, round: 1, duration: dur(500), easing: 'easeOutQuad', update: () => { el.textContent = String(obj.v); } });
}

/** 锁屏进场：品牌/时钟/用户分层 */
export function animateLockscreenIn(root: HTMLElement) {
  if (!enabled()) return;
  const anime = (window as any).anime;
  anime({ targets: root.querySelectorAll('.lock-top'), opacity: [0, 1], translateY: [-12, 0], duration: dur(500), easing: 'easeOutQuad' });
  anime({ targets: root.querySelectorAll('.lock-clock-wrap'), opacity: [0, 1], translateY: [22, 0], duration: dur(700), delay: dur(80), easing: 'cubicBezier(0.2,0.8,0.2,1)' });
  anime({ targets: root.querySelectorAll('.lock-user, .lock-misc'), opacity: [0, 1], translateY: [14, 0], delay: anime.stagger(90, { start: dur(200) }), duration: dur(500), easing: 'easeOutQuad' });
}

/** 多任务卡片展开 */
export function animateRecentsIn(cards: HTMLElement[]) {
  if (!enabled() || !cards.length) return;
  const anime = (window as any).anime;
  anime({ targets: cards, opacity: [0, 1], scale: [0.8, 1], translateY: [30, 0], delay: anime.stagger(55), duration: dur(420), easing: 'cubicBezier(0.2,0.8,0.2,1)' });
}

/** 按钮涟漪反馈（纯 CSS 兜底也可用） */
export function ripple(btn: HTMLElement, ev: MouseEvent) {
  if (store.getPrefs().noAnim) return;
  const r = document.createElement('span');
  r.className = 'ripple-wave';
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 2;
  r.style.width = r.style.height = size + 'px';
  r.style.left = (ev.clientX - rect.left - size / 2) + 'px';
  r.style.top = (ev.clientY - rect.top - size / 2) + 'px';
  btn.style.position = btn.style.position || 'relative';
  btn.style.overflow = 'hidden';
  btn.appendChild(r);
  setTimeout(() => r.remove(), 600);
}
