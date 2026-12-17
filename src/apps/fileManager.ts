import * as opfs from '../core/opfs';
import { bus, EVT } from '../core/bus';
import { toast, downloadBlob } from './helpers';

/** 文件管理器应用（挂载到窗口 body） */
export function mountFileManager(el: HTMLElement) {
  el.classList.add('no-pad');
  let path = '';
  let view: 'list' | 'grid' = 'list';

  el.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%">
      <div class="fm-toolbar" style="padding:14px 16px 0">
        <button class="btn btn-sm" id="fm-up">↑ 上级</button>
        <span class="fm-crumb" id="fm-crumb"></span>
        <button class="btn btn-outline btn-sm" id="fm-new">＋ 文件夹</button>
        <label class="btn btn-outline btn-sm" style="cursor:pointer">↑ 上传<input type="file" id="fm-file" multiple style="display:none"></label>
        <button class="btn btn-outline btn-sm" id="fm-view">▦ 视图</button>
      </div>
      <div id="fm-body" style="flex:1;overflow:auto;padding:8px 16px 16px"></div>
      <div style="padding:8px 16px;border-top:1px solid var(--line);font-size:.68rem;opacity:.55">
        <span id="fm-mode"></span> · 上传的文件可直接在此管理，也可从各工具导入
      </div>
    </div>`;

  const body = el.querySelector('#fm-body') as HTMLElement;
  const crumb = el.querySelector('#fm-crumb') as HTMLElement;

  const render = async () => {
    const entries = await opfs.listDir(path);
    crumb.innerHTML = `<b>此电脑</b>${path ? ' / ' + path.split('/').map((p, i, arr) => i === arr.length - 1 ? `<b>${p}</b>` : p).join(' / ') : ''}`;
    body.innerHTML = '';
    if (!entries.length) {
      body.innerHTML = '<div class="fm-empty">📂 空文件夹<br>点击「上传」添加文件，或「＋ 文件夹」新建目录</div>';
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

  const openEntry = (e: opfs.FSEntry) => {
    if (e.kind === 'dir') { path = path ? path + '/' + e.name : e.name; render(); return; }
    toast('文件：' + e.name + '（可在工具栏下载）');
  };

  const actionsFor = (name: string) => {
    const wrap = document.createElement('div'); wrap.className = 'fm-actions';
    // 下载
    const dl = document.createElement('button'); dl.textContent = '↓'; dl.title = '下载';
    dl.onclick = async (ev) => { ev.stopPropagation(); const b = await opfs.readFile(join(path, name)); if (b) downloadBlob(b, name); else toast('无法读取', 'error'); };
    // 重命名
    const rn = document.createElement('button'); rn.textContent = '✎'; rn.title = '重命名';
    rn.onclick = (ev) => { ev.stopPropagation(); const nn = prompt('新名称：', name); if (nn && nn !== name) opfs.rename(join(path, name), nn).then(ok => { toast(ok ? '已重命名' : '重命名失败', ok ? 'info' : 'error'); render(); }); };
    // 删除
    const del = document.createElement('button'); del.textContent = '🗑'; del.title = '删除';
    del.onclick = (ev) => { ev.stopPropagation(); if (confirm(`删除「${name}」？`)) opfs.remove(join(path, name)).then(ok => { toast(ok ? '已删除' : '删除失败', ok ? 'info' : 'error'); render(); }); };
    wrap.append(dl, rn, del);
    return wrap;
  };

  function makeRow(e: opfs.FSEntry): HTMLElement {
    const row = document.createElement('div'); row.className = 'fm-row';
    const ico = document.createElement('span'); ico.className = 'fm-ico'; ico.textContent = e.kind === 'dir' ? '📁' : fileIcon(e.name);
    const name = document.createElement('span'); name.className = 'fm-name'; name.textContent = e.name;
    const size = document.createElement('span'); size.className = 'fm-size'; size.textContent = e.kind === 'dir' ? '文件夹' : fmtSize(e.size || 0);
    row.append(ico, name, size, actionsFor(e.name));
    row.onclick = () => openEntry(e);
    return row;
  }
  function makeCard(e: opfs.FSEntry): HTMLElement {
    const card = document.createElement('div'); card.className = 'fm-card';
    const ico = document.createElement('div'); ico.className = 'fm-ico'; ico.textContent = e.kind === 'dir' ? '📁' : fileIcon(e.name);
    const name = document.createElement('div'); name.className = 'fm-name'; name.textContent = e.name;
    card.append(ico, name, actionsFor(e.name));
    card.onclick = () => openEntry(e);
    return card;
  }

  el.querySelector('#fm-up')!.addEventListener('click', () => {
    path = path.split('/').slice(0, -1).join('/'); render();
  });
  el.querySelector('#fm-new')!.addEventListener('click', () => {
    const name = prompt('文件夹名称：'); if (!name) return;
    opfs.mkdir(path, name).then(ok => { toast(ok ? '已创建' : '创建失败', ok ? 'info' : 'error'); render(); });
  });
  el.querySelector('#fm-file')!.addEventListener('change', async (ev) => {
    const files = (ev.target as HTMLInputElement).files; if (!files) return;
    let n = 0;
    for (const f of Array.from(files)) { if (await opfs.writeFile(path, f.name, f)) n++; }
    toast(`已上传 ${n} 个文件`); render();
  });
  el.querySelector('#fm-view')!.addEventListener('click', () => { view = view === 'list' ? 'grid' : 'list'; render(); });

  (el.querySelector('#fm-mode') as HTMLElement).textContent = opfs.isPersistent() ? 'OPFS 持久化存储' : '内存临时存储（浏览器不支持 OPFS）';
  const off = bus.on(EVT.FS_CHANGED, render);
  // 清理：监听窗口关闭（由 windowManager 调用 dispose）
  (el as any).__dispose = () => off();
  render();
}

function join(a: string, b: string) { return a ? a + '/' + b : b; }
function fmtSize(n: number): string { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }
function fileIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  const map: Record<string, string> = { png: '🖼️', jpg: '🖼️', jpeg: '🖼️', gif: '🖼️', webp: '🖼️', svg: '🖼️', mp4: '🎬', mp3: '🎵', wav: '🎵', pdf: '📕', txt: '📄', md: '📄', json: '📋', html: '🌐', zip: '🗜️' };
  return map[ext || ''] || '📄';
}
