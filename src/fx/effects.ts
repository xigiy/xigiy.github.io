/** 装饰特效：星空背景（Canvas 轻量版）+ 彩蛋入口 */
import { store } from '../core/store';

export function initEffects() {
  // 圈层装饰层
  const deco = document.createElement('div');
  deco.id = 'bg-decorations';
  deco.innerHTML = '<div class="deco deco-vs"></div><div class="deco deco-lxh"></div><div class="deco deco-zhongv"></div>';
  document.body.insertBefore(deco, document.body.firstChild);

  initStarfield();
}

function initStarfield() {
  const canvas = document.createElement('canvas');
  canvas.id = 'three-canvas';
  if (!store.getPrefs().starfield) canvas.style.opacity = '0';
  document.body.insertBefore(canvas, document.body.firstChild);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0, h = 0;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = window.innerWidth * dpr;
    h = canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const isDark = () => ['v/s', 'MC', '原创外链'].includes(document.body.getAttribute('data-theme') || '');
  const STAR_N = store.getPrefs().particles;
  const stars = Array.from({ length: STAR_N }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    z: Math.random() * 1.5 + 0.3,
    r: Math.random() * 1.6 + 0.4,
    tw: Math.random() * Math.PI * 2
  }));

  let frame = 0;
  const animate = () => {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const dark = isDark();
    for (const s of stars) {
      s.y += s.z * 0.12;
      if (s.y > window.innerHeight) { s.y = 0; s.x = Math.random() * window.innerWidth; }
      s.tw += 0.02;
      const a = (0.25 + 0.25 * Math.sin(s.tw)) * (dark ? 1 : 0.5);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = dark ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 0.5})`;
      ctx.fill();
    }
    frame = requestAnimationFrame(animate);
  };
  animate();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(frame); }
    else { animate(); }
  });
}
