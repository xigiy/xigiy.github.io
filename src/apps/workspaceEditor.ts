import type { Tool } from '../core/types';
import { TOOLS } from '../data/tools';
import {
  loadWorkspace, saveWorkspace, resetWorkspace, uid,
  customAppToTool, type Workspace, type CustomApp
} from '../core/workspace';
import { bus, EVT } from '../core/bus';
import { toast } from './helpers';
import { icon } from '../core/icons';

const COLORS = ['#2563eb', '#7c3aed', '#db2777', '#dc2626', '#ea580c', '#16a34a', '#0891b2', '#4f46e5', '#0f172a', '#64748b'];

export function mountWorkspaceEditor(el: HTMLElement) {
  el.innerHTML = `
    <div class="ws-layout">
      <div class="ws-nav">
        <button data-sec="apps" class="active">${icon('app')} 应用</button>
        <button data-sec="folders">${icon('folder')} 文件夹</button>
        <button data-sec="widgets">${icon('widget')} 小工具</button>
        <button data-sec="restore">${icon('reset')} 恢复</button>
      </div>
      <div class="ws-content" id="ws-content"></div>
    </div>`;
  const content = el.querySelector('#ws-content') as HTMLElement;
  let ws = loadWorkspace();

  const commit = () => { saveWorkspace(ws); bus.emit('workspace-changed'); };

  // ---------- 应用 ----------
  const renderApps = () => {
    const customRows = ws.customApps.map(a => `
      <div class="ws-item">
        <span class="ws-dot" style="background:${a.color}"></span>
        <div class="ws-item-main"><b>${a.name}</b><small>${a.openMode === 'inline' ? 'HTML 应用' : a.openMode} · ${a.folderId ? ws.folders.find(f => f.id === a.folderId)?.name || '文件夹' : '桌面根'}</small></div>
        <button class="ws-mini" data-edit-app="${a.id}">${icon('edit')}</button>
        <button class="ws-mini danger" data-del-app="${a.id}">${icon('trash')}</button>
      </div>`).join('');

    const builtinRows = TOOLS.map(t => {
      const inFolder = ws.assignments[t.name];
      const hidden = ws.hidden.includes(t.name);
      return `<div class="ws-item">
        <span class="ws-dot" style="background:${t.color || '#64748b'}"></span>
        <div class="ws-item-main"><b>${t.name}</b><small>${hidden ? '已移出桌面' : inFolder ? ws.folders.find(f => f.id === inFolder)?.name || '文件夹' : '桌面根'}</small></div>
        <select class="ws-select" data-assign="${t.name}">
          <option value="">桌面根</option>
          ${ws.folders.map(f => `<option value="${f.id}" ${inFolder === f.id ? 'selected' : ''}>${f.name}</option>`).join('')}
          <option value="__hidden" ${hidden ? 'selected' : ''}>移出桌面</option>
        </select>
      </div>`;
    }).join('');

    content.innerHTML = `
      <h3>应用管理</h3>
      <p class="desc">添加自定义应用，或把内置工具放进文件夹 / 移出桌面。</p>
      <div class="ws-block">
        <div class="ws-block-head"><b>添加自定义应用</b><button class="btn btn-sm" id="ws-add-app">${icon('plus')} 新建</button></div>
        <div id="ws-app-form"></div>
        ${customRows || '<div class="ws-empty">暂无自定义应用</div>'}
      </div>
      <div class="ws-block">
        <div class="ws-block-head"><b>内置工具归类</b></div>
        <div class="ws-list">${builtinRows}</div>
      </div>`;

    content.querySelector('#ws-add-app')!.addEventListener('click', () => showAppForm());
    content.querySelectorAll('[data-edit-app]').forEach(btn => btn.addEventListener('click', () => {
      const a = ws.customApps.find(x => x.id === (btn as HTMLElement).dataset.editApp);
      if (a) showAppForm(a);
    }));
    content.querySelectorAll('[data-del-app]').forEach(btn => btn.addEventListener('click', () => {
      const id = (btn as HTMLElement).dataset.delApp;
      ws.customApps = ws.customApps.filter(a => a.id !== id);
      commit(); renderApps(); toast('已删除应用');
    }));
    content.querySelectorAll('[data-assign]').forEach(sel => sel.addEventListener('change', () => {
      const name = (sel as HTMLSelectElement).dataset.assign!;
      const v = (sel as HTMLSelectElement).value;
      delete ws.assignments[name];
      ws.hidden = ws.hidden.filter(n => n !== name);
      if (v === '__hidden') ws.hidden.push(name);
      else if (v) ws.assignments[name] = v;
      commit(); renderApps(); toast('已更新归类');
    }));
  };

  const showAppForm = (edit?: CustomApp) => {
    const form = content.querySelector('#ws-app-form') as HTMLElement;
    const a = edit || { id: '', name: '', url: '', mark: 'APP', color: '#2563eb', openMode: 'link' as const, folderId: '', html: '' };
    form.innerHTML = `
      <div class="ws-form">
        <label>名称<input class="inline-input" id="af-name" value="${a.name}" placeholder="应用名称"></label>
        <label>图标文字<input class="inline-input" id="af-mark" value="${a.mark}" maxlength="5" placeholder="APP"></label>
        <label>颜色<select class="inline-input" id="af-color">${COLORS.map(c => `<option value="${c}" ${a.color === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label>打开方式<select class="inline-input" id="af-mode">
          <option value="link" ${a.openMode === 'link' ? 'selected' : ''}>外链（新标签页）</option>
          <option value="iframe" ${a.openMode === 'iframe' ? 'selected' : ''}>iframe（应用内）</option>
          <option value="inline" ${a.openMode === 'inline' ? 'selected' : ''}>HTML 应用（自定义代码）</option>
        </select></label>
        <label class="af-url-row">网址<input class="inline-input" id="af-url" value="${a.url}" placeholder="https://..."></label>
        <label class="af-html-row" style="display:none">HTML 源码<textarea class="inline-input" id="af-html" style="height:120px;font-family:monospace" placeholder="&lt;h1&gt;Hello&lt;/h1&gt;">${(a.html || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</textarea></label>
        <label>所在文件夹<select class="inline-input" id="af-folder">
          <option value="">桌面根</option>
          ${ws.folders.map(f => `<option value="${f.id}" ${a.folderId === f.id ? 'selected' : ''}>${f.name}</option>`).join('')}
        </select></label>
        <div class="inline-btn-row">
          <button class="btn btn-sm" id="af-save">保存</button>
          <button class="btn btn-outline btn-sm" id="af-cancel">取消</button>
        </div>
      </div>`;
    const modeSel = form.querySelector('#af-mode') as HTMLSelectElement;
    const toggle = () => {
      (form.querySelector('.af-url-row') as HTMLElement).style.display = modeSel.value === 'inline' ? 'none' : '';
      (form.querySelector('.af-html-row') as HTMLElement).style.display = modeSel.value === 'inline' ? '' : 'none';
    };
    modeSel.addEventListener('change', toggle); toggle();
    form.querySelector('#af-cancel')!.addEventListener('click', () => { form.innerHTML = ''; });
    form.querySelector('#af-save')!.addEventListener('click', () => {
      const name = (form.querySelector('#af-name') as HTMLInputElement).value.trim();
      if (!name) return toast('请输入名称', 'error');
      const mode = modeSel.value as CustomApp['openMode'];
      const html = (form.querySelector('#af-html') as HTMLTextAreaElement)?.value.replace(/&lt;/g, '<').replace(/&gt;/g, '>') || '';
      const data: CustomApp = {
        id: edit?.id || uid(), name,
        mark: (form.querySelector('#af-mark') as HTMLInputElement).value.trim() || 'APP',
        color: (form.querySelector('#af-color') as HTMLSelectElement).value,
        url: (form.querySelector('#af-url') as HTMLInputElement)?.value.trim() || '',
        openMode: mode, html: mode === 'inline' ? html : undefined,
        folderId: (form.querySelector('#af-folder') as HTMLSelectElement).value || undefined,
        custom: true
      };
      if (edit) ws.customApps = ws.customApps.map(x => x.id === edit.id ? data : x);
      else ws.customApps.push(data);
      commit(); renderApps(); toast(edit ? '已保存' : '已添加应用');
    });
  };

  // ---------- 文件夹 ----------
  const renderFolders = () => {
    const rows = ws.folders.map(f => {
      const count = ws.customApps.filter(a => a.folderId === f.id).length + Object.values(ws.assignments).filter(id => id === f.id).length;
      return `<div class="ws-item">
        <span class="ws-dot" style="background:${f.color}"></span>
        <div class="ws-item-main"><b>${f.name}</b><small>${count} 个应用</small></div>
        <button class="ws-mini danger" data-del-folder="${f.id}">${icon('trash')}</button>
      </div>`;
    }).join('');
    content.innerHTML = `
      <h3>文件夹管理</h3>
      <p class="desc">新建文件夹后，可在「应用」页把工具放进去。</p>
      <div class="ws-form">
        <label>名称<input class="inline-input" id="wf-name" placeholder="新文件夹"></label>
        <label>颜色<select class="inline-input" id="wf-color">${COLORS.map(c => `<option value="${c}">${c}</option>`).join('')}</select></label>
        <button class="btn btn-sm" id="wf-add">${icon('plus')} 新建文件夹</button>
      </div>
      <div class="ws-list">${rows || '<div class="ws-empty">暂无自定义文件夹</div>'}</div>`;
    content.querySelector('#wf-add')!.addEventListener('click', () => {
      const name = (content.querySelector('#wf-name') as HTMLInputElement).value.trim();
      if (!name) return toast('请输入名称', 'error');
      ws.folders.push({ id: uid(), name, color: (content.querySelector('#wf-color') as HTMLSelectElement).value });
      commit(); renderFolders(); toast('已新建文件夹');
    });
    content.querySelectorAll('[data-del-folder]').forEach(btn => btn.addEventListener('click', () => {
      const id = (btn as HTMLElement).dataset.delFolder;
      ws.folders = ws.folders.filter(f => f.id !== id);
      ws.customApps.forEach(a => { if (a.folderId === id) delete a.folderId; });
      Object.keys(ws.assignments).forEach(k => { if (ws.assignments[k] === id) delete ws.assignments[k]; });
      commit(); renderFolders(); toast('已删除文件夹，其中应用移回桌面');
    }));
  };

  // ---------- 小工具 ----------
  const renderWidgets = () => {
    const rows = ws.widgets.map(w => `
      <div class="ws-item">
        <span class="ws-dot" style="background:#0891b2"></span>
        <div class="ws-item-main"><b>${w.title}</b><small>${w.content.slice(0, 40)}</small></div>
        <button class="ws-mini danger" data-del-widget="${w.id}">${icon('trash')}</button>
      </div>`).join('');
    content.innerHTML = `
      <h3>自定义小工具</h3>
      <p class="desc">小工具会显示在桌面小组件区，内容支持纯文本。</p>
      <div class="ws-form">
        <label>标题<input class="inline-input" id="wg-title" placeholder="小工具标题"></label>
        <label>内容<textarea class="inline-input" id="wg-content" style="height:80px" placeholder="显示的内容"></textarea></label>
        <button class="btn btn-sm" id="wg-add">${icon('plus')} 添加小工具</button>
      </div>
      <div class="ws-list">${rows || '<div class="ws-empty">暂无自定义小工具</div>'}</div>`;
    content.querySelector('#wg-add')!.addEventListener('click', () => {
      const title = (content.querySelector('#wg-title') as HTMLInputElement).value.trim();
      const text = (content.querySelector('#wg-content') as HTMLTextAreaElement).value.trim();
      if (!title) return toast('请输入标题', 'error');
      ws.widgets.push({ id: uid(), title, content: text });
      commit(); renderWidgets(); toast('已添加小工具');
    });
    content.querySelectorAll('[data-del-widget]').forEach(btn => btn.addEventListener('click', () => {
      ws.widgets = ws.widgets.filter(w => w.id !== (btn as HTMLElement).dataset.delWidget);
      commit(); renderWidgets(); toast('已删除');
    }));
  };

  // ---------- 恢复 ----------
  const renderRestore = () => {
    content.innerHTML = `
      <h3>恢复默认</h3>
      <p class="desc">清除所有自定义应用、文件夹、归类与小工具，恢复初始工作区。不影响主题与文件。</p>
      <div class="ws-form">
        <button class="btn" id="ws-reset">${icon('reset')} 一键恢复默认工作区</button>
      </div>`;
    content.querySelector('#ws-reset')!.addEventListener('click', () => {
      if (!confirm('确定恢复默认工作区？所有自定义应用与文件夹将被删除。')) return;
      resetWorkspace();
      ws = loadWorkspace();
      commit(); toast('已恢复默认');
    });
  };

  const sections: Record<string, () => void> = { apps: renderApps, folders: renderFolders, widgets: renderWidgets, restore: renderRestore };
  el.querySelectorAll('.ws-nav button').forEach(btn => btn.addEventListener('click', () => {
    el.querySelectorAll('.ws-nav button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    sections[(btn as HTMLElement).dataset.sec!]?.();
  }));
  renderApps();
}
