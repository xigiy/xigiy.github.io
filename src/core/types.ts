export type ThemeName =
  | '通用工具'
  | 'v/s'
  | 'LXH'
  | 'MC'
  | '中V'
  | '原创外链';

export type ToolStatus = 'inline' | 'external' | 'placeholder';
export type ToolCategory = '通用工具' | '原创外链' | 'v/s' | 'LXH' | '中V' | 'MC';

export interface Tool {
  name: string;
  tagline: string;
  longDesc: string;
  url: string;
  mark: string;
  badge: string;
  category: ToolCategory;
  group?: string;
  platform?: string[];
  year?: string;
  status: ToolStatus;
  inlineType?: string;
  needsNet?: boolean;
  /** 桌面图标配色（系统外壳用） */
  color?: string;
  /** 是否为文件系统类核心应用 */
  core?: boolean;
}
