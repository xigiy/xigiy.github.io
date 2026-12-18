import type { Tool } from '../../core/types';
import { loadWorkspace } from '../../core/workspace';

/** 自定义 HTML 应用：渲染用户保存的 HTML 源码 */
export function mountCustomHtml(el: HTMLElement, tool: Tool) {
  const id = (tool as any).custom;
  const app = loadWorkspace().customApps.find(a => a.id === id);
  if (!app || !app.html) {
    el.innerHTML = '<div class="tool-intro">该自定义应用没有 HTML 内容。</div>';
    return;
  }
  el.classList.add('no-pad');
  const frame = document.createElement('iframe');
  frame.className = 'iframe-app';
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-modals');
  frame.srcdoc = app.html;
  el.appendChild(frame);
}
