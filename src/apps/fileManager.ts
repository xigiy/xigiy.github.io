import * as opfs from '../core/opfs';
import { bus, EVT } from '../core/bus';
import { toast, downloadBlob } from './helpers';
import { icon, fileIconName } from '../core/icons';

/** 文件管理器应用（挂载到窗口 body） */
export function mountFileManager(el: HTMLElement) {
  el.classList.add('no-pad');
  let path = '';
  let view: 'list' | 'grid' = 'list';
  let editor: any = null;

  el.innerHTML = `
    <div class="fm-app">
      <div class="fm-toolbar">
        <button class="btn btn-sm" id="fm-up">${icon('back')} 上级</button>
        <span class="fm-crumb" id="fm-crumb"></span>
        <button class="btn btn-outline btn-sm" id="fm-new-folder">${icon('folder')} 文件夹</button>
        <button class="btn btn-outline btn-sm" id="fm-new-file">${icon('plus')} 文件</button>
        <label class="btn btn-outline btn-sm fm-upload">${icon('upload')} 上传<input type="file" id="fm-file" multiple style="display:none"></label>
        <button class="btn btn-outline btn-sm" id="fm-view">${icon('grid')}</button>
      </div>
      <div id="fm-body" class="fm-body"></div>
      <div id="fm-editor" class="fm-editor" style="display:none">
        <div class="fm-editor-head">
          <span id="fm-editor-name"></span>
          <div>
            <button class="btn btn-sm" id="fm-save">${icon('save')} 保存</button>
            <button class="btn btn-outline btn-sm" id="fm-editor-close">${icon('close')}</button>
          </div>
        </div>
        <textarea id="fm-code"></textarea>
      </div>
      <div class="fm-footer"><span id="fm-mode"></span> · 上传的文件可直接在此管理，也可从各工具导入</div>
    </div>`;

  const body = el.querySelector('#fm-body') as HTMLElement;
  const crumb = el.querySelector('#fm-crumb') as HTMLElement;
  const editorBox = el.querySelector('#fm-editor') as HTMLElement;

  const render = async () => {
    const entries = await opfs.listDir(path);
    crumb.innerHTML = `<b>此电脑</b>${path ? ' / ' + path.split('/').map((p, i, arr) => i === arr.length - 1 ? `<b>${p}</b>` : p).join(' / ') : ''}`;
    body.innerHTML = '';
    if (!entries.length) {
      body.innerHTML = `<div class="fm-empty">${icon('folderOpen')}<br>空文件夹<br><small>点击上传添加文件，或新建文件夹 / 文件</small></div>`;
    } else if (view === 'list') {
      const list = document.createElement('div'); list.className = 'fm-list';
      entries.forEach(e => list.appendChild(makeRow(e)));
      body.appendChild(list);
    } else {
      const grid = document.createElement('div'); grid.className = 'fm-grid';
      entries.forEach(e => grid.appendChild(makeCard(e)));
      body.appendChild(grid);
    }
  };

  const openEntry = async (e: opfs.FSEntry) => {
    if (e.kind === 'dir') { path = path ? path + '/' + e.name : e.name; render(); return; }
    const blob = await opfs.readFile(join(path, e.name));
    if (!blob) return toast('无法读取文件', 'error');
    const isText = e.name.match(/\.(txt|md|json|html?|css|js|xml|yml|yaml|csv|log|svg)$/i) || blob.type.startsWith('text/');
    if (isText) { await openEditor(e.name, await blob.text()); return; }
    if (blob.type.startsWith('image/')) { previewImage(e.name, blob); return; }
    downloadBlob(blob, e.name);
  };

  const openEditor = async (name: string, text: string) => {
    editorBox.style.display = 'flex';
    body.style.display = 'none';
    (el.querySelector('#fm-editor-name') as HTMLElement).textContent = name;
    const ta = el.querySelector('#fm-code') as HTMLTextAreaElement;
    try {
      await ensureCodeMirror();
      if ((window as any).CodeMirror) {
        if (editor) editor.toTextArea();
        editor = (window as any).CodeMirror.fromTextArea(ta, {
          lineNumbers: true, lineWrapping: true, mode: guessMode(name)
        });
        editor.setValue(text);
        editor.setSize('100%', '100%');
        return;
      }
    } catch { /* 回退 textarea */ }
    ta.value = text;
  };

  const closeEditor = () => {
    if (editor) { editor.toTextArea(); editor = null; }
    editorBox.style.display = 'none';
    body.style.display = '';
  };

  const actionsFor = (name: string) => {
    const wrap = document.createElement('div'); wrap.className = 'fm-actions';
    const mk = (ico: string, title: string, fn: (e: Event) => void) => {
      const b = document.createElement('button'); b.innerHTML = icon(ico); b.title = title;
      b.addEventListener('click', fn); return b;
    };
    wrap.append(
      mk('download', '下载', ev => { ev.stopPropagation(); opfs.readFile(join(path, name)).then(b => b && downloadBlob(b, name)); }),
      mk('edit', '重命名', ev => { ev.stopPropagation(); const nn = prompt('新名称：', name); if (nn && nn !== name) opfs.rename(join(path, name), nn).then(() => render()); }),
      mk('trash', '删除', ev => { ev.stopPropagation(); if (confirm(`删除「${name}」？`)) opfs.remove(join(path, name)).then(() => render()); })
    );
    return wrap;
  };

  const makeRow = (e: opfs.FSEntry): HTMLElement => {
    const row = document.createElement('div'); row.className = 'fm-row';
    const ico = document.createElement('span'); ico.className = 'fm-ico'; ico.innerHTML = icon(e.kind === 'dir' ? 'folder' : fileIconName(e.name));
    const name = document.createElement('span'); name.className = 'fm-name'; name.textContent = e.name;
    const size = document.createElement('span'); size.className = 'fm-size'; size.textContent = e.kind === 'dir' ? '文件夹' : fmtSize(e.size || 0);
    row.append(ico, name, size, actionsFor(e.name));
    row.addEventListener('click', () => openEntry(e));
    return row;
  };
  const makeCard = (e: opfs.FSEntry): HTMLElement => {
    const card = document.createElement('div'); card.className = 'fm-card';
    const ico = document.createElement('div'); ico.className = 'fm-ico'; ico.innerHTML = icon(e.kind === 'dir' ? 'folder' : fileIconName(e.name));
    const name = document.createElement('div'); name.className = 'fm-name'; name.textContent = e.name;
    card.append(ico, name, actionsFor(e.name));
    card.addEventListener('click', () => openEntry(e));
    return card;
  };

  const previewImage = (name: string, blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const ov = document.createElement('div');
    ov.className = 'fm-preview';
    ov.innerHTML = `<div class="fm-preview-box"><img src="${url}" alt="${name}"><div class="inline-btn-row"><button class="btn btn-sm" id="fp-close">关闭</button><button class="btn btn-outline btn-sm" id="fp-dl">下载</button></div></div>`;
    el.querySelector('.fm-app')!.appendChild(ov);
    ov.querySelector('#fp-close')!.addEventListener('click', () => { ov.remove(); URL.revokeObjectURL(url); });
    ov.querySelector('#fp-dl')!.addEventListener('click', () => downloadBlob(blob, name));
  };

  el.querySelector('#fm-up')!.addEventListener('click', () => { path = path.split('/').slice(0, -1).join('/'); render(); });
  el.querySelector('#fm-new-folder')!.addEventListener('click', () => {
    const name = prompt('文件夹名称：'); if (!name) return;
    opfs.mkdir(path, name).then(ok => { toast(ok ? '已创建' : '创建失败', ok ? 'info' : 'error'); render(); });
  });
  el.querySelector('#fm-new-file')!.addEventListener('click', () => {
    const name = prompt('文件名（如 note.txt）：'); if (!name) return;
    opfs.writeFile(path, name, new Blob([''], { type: 'text/plain' })).then(ok => {
      if (!ok) return toast('创建失败', 'error');
      render(); openEditor(name, '');
    });
  });
  el.querySelector('#fm-file')!.addEventListener('change', async ev => {
    const files = (ev.target as HTMLInputElement).files; if (!files) return;
    let n = 0;
    for (const f of Array.from(files)) if (await opfs.writeFile(path, f.name, f)) n++;
    toast(`已上传 ${n} 个文件`); render();
  });
  el.querySelector('#fm-view')!.addEventListener('click', () => { view = view === 'list' ? 'grid' : 'list'; render(); });
  el.querySelector('#fm-save')!.addEventListener('click', async () => {
    const name = (el.querySelector('#fm-editor-name') as HTMLElement).textContent!;
    const text = editor ? editor.getValue() : (el.querySelector('#fm-code') as HTMLTextAreaElement).value;
    const ok = await opfs.writeFile(path, name, new Blob([text], { type: 'text/plain' }));
    toast(ok ? '已保存' : '保存失败', ok ? 'info' : 'error');
  });
  el.querySelector('#fm-editor-close')!.addEventListener('click', closeEditor);

  (el.querySelector('#fm-mode') as HTMLElement).textContent = opfs.isPersistent() ? 'OPFS 持久化存储' : '内存临时存储';
  const off = bus.on(EVT.FS_CHANGED, () => { if (editorBox.style.display === 'none') render(); });
  (el as any).__dispose = () => { off(); if (editor) { editor.toTextArea(); editor = null; } };
  render();
}

let cmPromise: Promise<void> | null = null;
function ensureCodeMirror(): Promise<void> {
  if ((window as any).CodeMirror) return Promise.resolve();
  if (cmPromise) return cmPromise;
  cmPromise = new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://cdn.jsdelivr.net/npm/codemirror@5.65.16/lib/codemirror.min.css';
    document.head.appendChild(css);
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/codemirror@5.65.16/lib/codemirror.min.js';
    s.onload = () => resolve(); s.onerror = () => reject(new Error('load fail'));
    document.head.appendChild(s);
  });
  return cmPromise;
}
function guessMode(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  const map: Record<string, string> = { html: 'text/html', htm: 'text/html', js: 'javascript', css: 'text/css', json: 'application/json', xml: 'text/xml', md: 'markdown', yml: 'yaml', yaml: 'yaml' };
  return map[ext || ''] || 'text/plain';
}
function join(a: string, b: string) { return a ? a + '/' + b : b; }
function fmtSize(n: number): string { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }
