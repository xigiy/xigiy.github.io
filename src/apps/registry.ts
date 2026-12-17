import type { Tool } from '../core/types';
import { textTools } from './builtin/textTools';
import { mediaTools } from './builtin/mediaTools';
import { lifeTools } from './builtin/lifeTools';
import { mountFileManager } from './fileManager';
import { mountSettings } from './settings';

export const BUILTIN: Record<string, (el: HTMLElement, tool: Tool) => void> = {
  ...textTools,
  ...mediaTools,
  ...lifeTools,
  filemanager: (el) => mountFileManager(el),
  settings: (el) => mountSettings(el)
} as any;

/** 系统内置应用（不在 TOOLS 数据里，但作为应用出现） */
export const SYSTEM_APPS: Tool[] = [
  { name: '设置', tagline: '系统设置与外观切换。', longDesc: '在这里切换主题、管理存储、查看系统信息。', url: '#', mark: 'SET', badge: '系统', category: '通用工具', status: 'inline', inlineType: 'settings', color: '#64748b' },
  { name: '文件管理器', tagline: '管理 OPFS 虚拟文件系统。', longDesc: '上传、下载、新建文件夹，导入各工具的文件。', url: '#', mark: 'FILE', badge: '系统', category: '通用工具', status: 'inline', inlineType: 'filemanager', color: '#0ea5e9' }
];

export function isBuiltin(tool: Tool): boolean {
  return tool.status === 'inline' && !!tool.inlineType && !!BUILTIN[tool.inlineType];
}

export function findToolByInlineType(type: string): Tool | undefined {
  return [...SYSTEM_APPS].find(t => t.inlineType === type);
}
