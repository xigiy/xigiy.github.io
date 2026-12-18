/**
 * OPFS 虚拟文件系统封装
 * 提供：目录列举、上传、下载、新建文件夹、删除、重命名。
 * 不支持 OPFS 时回退到内存目录树（保证功能可用）。
 */
import { bus, EVT } from './bus';

export interface FSEntry {
  name: string;
  kind: 'file' | 'dir';
  size?: number;
  handle?: FileSystemHandle;
}

// 内存回退结构
interface MemNode { kind: 'file' | 'dir'; data?: Uint8Array; children?: Map<string, MemNode>; }
const memRoot: MemNode = { kind: 'dir', children: new Map() };

let rootPromise: Promise<FileSystemDirectoryHandle | null> | null = null;

function supportsOPFS(): boolean {
  return typeof navigator !== 'undefined' && 'storage' in navigator && typeof (navigator.storage as any).getDirectory === 'function';
}

export async function getRoot(): Promise<FileSystemDirectoryHandle | null> {
  if (!supportsOPFS()) return null;
  if (!rootPromise) rootPromise = (navigator.storage as any).getDirectory().catch(() => null);
  return rootPromise;
}

/** 把路径 "a/b/c" 拆解并逐级取得目录 handle；不存在则创建。OPFS 不可用返回 null。 */
async function resolveDir(path: string, create = false): Promise<FileSystemDirectoryHandle | null> {
  const root = await getRoot();
  if (!root) return null;
  let dir = root;
  const parts = path.split('/').filter(Boolean);
  for (const part of parts) {
    try {
      dir = await dir.getDirectoryHandle(part, { create });
    } catch {
      return null;
    }
  }
  return dir;
}

function memResolve(path: string, create = false): MemNode | null {
  let node = memRoot;
  for (const part of path.split('/').filter(Boolean)) {
    if (!node.children) return null;
    if (!node.children.has(part)) {
      if (!create) return null;
      node.children.set(part, { kind: 'dir', children: new Map() });
    }
    node = node.children.get(part)!;
    if (node.kind !== 'dir') return null;
  }
  return node;
}

function changed() { bus.emit(EVT.FS_CHANGED); }

/** 列举目录内容 */
export async function listDir(path = ''): Promise<FSEntry[]> {
  const dir = await resolveDir(path, false);
  if (dir) {
    const out: FSEntry[] = [];
    for await (const [name, handle] of (dir as any).entries()) {
      // OPFS 的 handle.kind 为 'file' | 'directory'，统一规范化为 'dir'
      const kind: 'file' | 'dir' = handle.kind === 'directory' ? 'dir' : 'file';
      out.push({
        name,
        kind,
        size: kind === 'file' ? (await (handle as FileSystemFileHandle).getFile()).size : undefined,
        handle
      });
    }
    return out.sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'dir' ? -1 : 1));
  }
  // 内存回退
  const node = memResolve(path, false);
  if (!node?.children) return [];
  return Array.from(node.children.entries()).map(([name, n]) => ({
    name, kind: n.kind, size: n.data?.byteLength
  })).sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'dir' ? -1 : 1));
}

/** 新建文件夹 */
export async function mkdir(parent: string, name: string): Promise<boolean> {
  const dir = await resolveDir(parent, true);
  if (dir) {
    try { await dir.getDirectoryHandle(name, { create: true }); changed(); return true; } catch { return false; }
  }
  const node = memResolve(parent, true);
  if (node?.children && !node.children.has(name)) {
    node.children.set(name, { kind: 'dir', children: new Map() });
    changed(); return true;
  }
  return false;
}

/** 上传/写入文件 */
export async function writeFile(parent: string, name: string, data: Blob | ArrayBuffer | Uint8Array): Promise<boolean> {
  const buf = data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : data instanceof ArrayBuffer ? new Uint8Array(data) : data;
  const dir = await resolveDir(parent, true);
  if (dir) {
    try {
      const fh = await dir.getFileHandle(name, { create: true });
      const w = await (fh as any).createWritable();
      await w.write(buf);
      await w.close();
      changed(); return true;
    } catch { return false; }
  }
  const node = memResolve(parent, true);
  if (node?.children) {
    node.children.set(name, { kind: 'file', data: new Uint8Array(buf) });
    changed(); return true;
  }
  return false;
}

/** 读取文件为 Blob（供下载/预览） */
export async function readFile(path: string): Promise<Blob | null> {
  const parts = path.split('/').filter(Boolean);
  const fileName = parts.pop();
  if (!fileName) return null;
  const parent = parts.join('/');
  const dir = await resolveDir(parent, false);
  if (dir) {
    try {
      const fh = await dir.getFileHandle(fileName);
      return await fh.getFile();
    } catch { return null; }
  }
  const node = memResolve(parent, false);
  const f = node?.children?.get(fileName);
  if (f?.data) return new Blob([f.data as any]);
  return null;
}

/** 删除条目 */
export async function remove(path: string): Promise<boolean> {
  const parts = path.split('/').filter(Boolean);
  const name = parts.pop();
  if (!name) return false;
  const parent = parts.join('/');
  const dir = await resolveDir(parent, false);
  if (dir) {
    try { await dir.removeEntry(name, { recursive: true }); changed(); return true; } catch { return false; }
  }
  const node = memResolve(parent, false);
  if (node?.children?.delete(name)) { changed(); return true; }
  return false;
}

/** 重命名 */
export async function rename(path: string, newName: string): Promise<boolean> {
  const blob = await readFile(path);
  const parts = path.split('/').filter(Boolean);
  const oldName = parts.pop()!;
  const parent = parts.join('/');
  const entries = await listDir(parent);
  const entry = entries.find(e => e.name === oldName);
  if (!entry) return false;
  if (entry.kind === 'file') {
    if (!blob) return false;
    const ok = await writeFile(parent, newName, blob);
    if (ok) await remove(path);
    return ok;
  }
  // 目录重命名：新建 + 逐个搬移（浅层）
  const created = await mkdir(parent, newName);
  if (!created) return false;
  const children = await listDir([parent, oldName].filter(Boolean).join('/'));
  for (const c of children) {
    const cp = [parent, oldName, c.name].filter(Boolean).join('/');
    const np = [parent, newName, c.name].filter(Boolean).join('/');
    if (c.kind === 'file') {
      const b = await readFile(cp);
      if (b) await writeFile([parent, newName].filter(Boolean).join('/'), c.name, b);
    } else {
      const sub = await listDir(cp);
      await mkdir([parent, newName].filter(Boolean).join('/'), c.name);
      for (const sc of sub) {
        const sb = await readFile([cp, sc.name].join('/'));
        if (sb) await writeFile([parent, newName, c.name].filter(Boolean).join('/'), sc.name, sb);
      }
    }
  }
  await remove(path);
  return true;
}

/** 是否为 OPFS（否则内存模式）*/
export function isPersistent(): boolean { return supportsOPFS(); }
