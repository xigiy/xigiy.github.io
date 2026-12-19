/**
 * 统一图标系统 —— 全部为内联 SVG，不含任何 emoji。
 * 用法：icon('folder') 返回可直接插入 innerHTML 的 svg 字符串。
 */
const S = (path: string, extra = '') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${path}</svg>`;

const P: Record<string, string> = {
  folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/>',
  folderOpen: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v2H3z"/><path d="M3 11h18l-2 6a2 2 0 0 1-2 1.5H5a2 2 0 0 1-2-1.5z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6h.09A1.7 1.7 0 0 0 10 3.05V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/>',
  filemanager: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  recents: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  upload: '<path d="M12 17V5M7 10l5-5 5 5M4 21h16"/>',
  save: '<path d="M5 3h12l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  check: '<path d="M5 13l4 4L19 7"/>',
  app: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h6v6H9z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',
  iframe: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/>',
  widget: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h8V3M11 12v9M13 12h8"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  arrowUp: '<path d="M12 20V5M6 11l6-6 6 6"/>',
  arrowDown: '<path d="M12 4v15M6 13l6 6 6-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  // 工具语义图标
  hash: '<path d="M5 9h14M4 15h14M10 3L8 21M16 3l-2 18"/>',
  regex: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M9 9l4 4M13 9l-4 4"/>',
  code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  braces: '<path d="M8 4c-2 0-2 3-2 4s-1 2-2 2c1 0 2 1 2 2s0 4 2 4M16 4c2 0 2 3 2 4s1 2 2 2c-1 0-2 1-2 2s0 4-2 4"/>',
  crystal: '<path d="M12 2l7 6-7 14L5 8z"/><path d="M5 8h14M12 2v20"/>',
  text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  base: '<path d="M4 7h16M4 12h12M4 17h16"/><text x="2" y="9" font-size="6" fill="currentColor" stroke="none">2</text>',
  key: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v3"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-1.1-.9-2-2-2h-1a2 2 0 0 1 0-4h6a3 3 0 0 0 3-3c0-4-4-7-8-7z"/>',
  scale: '<path d="M12 3v18M5 7h14M4 7l-2 6h4zM20 7l-2 6h4z"/>',
  yuan: '<path d="M6 4l6 7 6-7M12 11v9M7 13h10M7 17h10"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM19 19h2v2h-2zM14 19h2M19 14v2"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="M21 16l-5-5-6 6"/>',
  stitch: '<rect x="3" y="5" width="8" height="14" rx="1"/><rect x="13" y="5" width="8" height="14" rx="1"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h3l7 5V5L7 10H4a1 1 0 0 0-1 1z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 13V9M9 2h6M12 5V2"/>',
  leaf: '<path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14z"/><path d="M5 19c3-3 6-5 10-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  lottery: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h.01M12 9h.01M16 9h.01M8 13h.01M12 13h.01M16 13h.01M8 17h8"/>',
  fingerprint: '<path d="M12 4a8 8 0 0 0-8 8M12 8a4 4 0 0 0-4 4M20 12a8 8 0 0 1-3 6M12 12a4 4 0 0 1 4 4M7 20a8 8 0 0 0 10 0M12 16v4"/>',
  chat: '<path d="M4 5h16v10H8l-4 4z"/>',
  spectrum: '<path d="M3 17l3-8 3 5 3-10 3 13 3-6 3 6"/>',
  game: '<rect x="3" y="7" width="18" height="10" rx="4"/><path d="M8 10v4M6 12h4M15 11h.01M18 13h.01"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>'
};

/** 工具 inlineType → 语义图标名 */
const TOOL_GLYPH: Record<string, string> = {
  sha256: 'hash', regex: 'regex', json: 'braces', 'html-preview': 'code', uuid: 'crystal',
  'text-tools': 'text', 'base-conv': 'base', timestamp: 'clock', password: 'key',
  'color-conv': 'palette', 'unit-conv': 'scale', 'rmb-upper': 'yuan', 'rand-num': 'dice',
  qrcode: 'qr', 'image-compress': 'image', grid9: 'grid', 'image-stitch': 'stitch', exif: 'shield',
  danmaku: 'megaphone', 'clock-timer': 'timer', pomodoro: 'leaf', 'todo-board': 'calendar',
  'random-picker': 'lottery', totp: 'fingerprint', filemanager: 'filemanager', settings: 'settings',
  workspace: 'grid', 'custom-html': 'code'
};

/** 取工具的语义图标 SVG（按 inlineType） */
export function toolGlyph(inlineType?: string, fallbackMark = 'APP'): string {
  if (inlineType && TOOL_GLYPH[inlineType]) return icon(TOOL_GLYPH[inlineType]);
  return `<span class="glyph-text">${fallbackMark.slice(0, 4)}</span>`;
}

/** 按分类推断外链工具的语义图标 */
export function categoryGlyph(category: string): string {
  const map: Record<string, string> = { 'v/s': 'film', LXH: 'leaf', 中V: 'chat', MC: 'game', '原创外链': 'spectrum', '通用工具': 'grid' };
  return icon(map[category] || 'app');
}

export function icon(name: keyof typeof P | string, cls = ''): string {
  return S(P[name] || P.app, cls ? `class="${cls}"` : '');
}

/** 文件类型 → 图标名（非 emoji） */
export function fileIconName(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  const map: Record<string, string> = {
    png: 'file', jpg: 'file', jpeg: 'file', gif: 'file', webp: 'file', svg: 'file',
    mp4: 'file', mp3: 'file', wav: 'file', pdf: 'file', txt: 'file', md: 'file',
    json: 'file', html: 'iframe', js: 'file', css: 'file', zip: 'file'
  };
  return map[ext || ''] || 'file';
}
