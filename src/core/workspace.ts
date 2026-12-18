/**
 * 工作区配置：自定义应用、文件夹归类、自定义小工具。
 * 全部存 localStorage，与 OPFS 文件系统独立。
 */
import type { Tool } from './types';

const KEY = 'vwos_workspace';

export interface CustomApp {
  id: string;
  name: string;
  url: string;
  mark: string;
  color: string;
  openMode: 'link' | 'iframe' | 'inline';   // 外链 / iframe / HTML(内联渲染)
  html?: string;                             // openMode=inline 时的 HTML 源码
  folderId?: string;                         // 所在文件夹
  custom: true;
}

export interface WorkspaceFolder {
  id: string;
  name: string;
  color: string;
}

export interface CustomWidget {
  id: string;
  title: string;
  content: string;
}

export interface Workspace {
  folders: WorkspaceFolder[];
  customApps: CustomApp[];
  /** 内置工具 name → 文件夹 id（未设置则在桌面根） */
  assignments: Record<string, string>;
  /** 从桌面隐藏的内置工具 name（移出到"全部应用"之外） */
  hidden: string[];
  widgets: CustomWidget[];
}

function blank(): Workspace {
  return { folders: [], customApps: [], assignments: {}, hidden: [], widgets: [] };
}

export function loadWorkspace(): Workspace {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const w = JSON.parse(raw) as Workspace;
    return {
      folders: w.folders || [],
      customApps: w.customApps || [],
      assignments: w.assignments || {},
      hidden: w.hidden || [],
      widgets: w.widgets || []
    };
  } catch { return blank(); }
}

export function saveWorkspace(w: Workspace) {
  try { localStorage.setItem(KEY, JSON.stringify(w)); } catch { /* ignore */ }
}

export function resetWorkspace() { localStorage.removeItem(KEY); }

export function uid(): string {
  return 'id_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** 把 CustomApp 转成 Tool，供窗口系统统一打开 */
export function customAppToTool(a: CustomApp): Tool {
  return {
    name: a.name,
    tagline: a.openMode === 'inline' ? '自定义 HTML 应用' : '自定义应用',
    longDesc: a.name,
    url: a.url,
    mark: a.mark,
    badge: '自定义',
    category: '通用工具',
    status: a.openMode === 'inline' ? 'inline' : 'external',
    inlineType: a.openMode === 'inline' ? 'custom-html' : undefined,
    color: a.color,
    needsNet: a.openMode !== 'inline',
    custom: a.id
  } as Tool;
}
