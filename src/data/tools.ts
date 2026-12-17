import type { Tool } from '../core/types';

/**
 * 全站工具数据 —— 从原站完整迁移（30 个条目）。
 * color 字段为新系统桌面图标配色，其余字段语义与原站一致。
 */
export const TOOLS: Tool[] = [
  { name: "SHA-256 哈希", tagline: "本地生成 SHA-256 哈希值。", longDesc: "使用 Web Crypto API 在浏览器本地计算。", url: "#", mark: "SHA", badge: "内置", category: "通用工具", group: "文本与开发", platform: ["Web"], year: "2026", status: "inline", inlineType: "sha256", needsNet: false, color: "#3b82f6" },
  { name: "正则测试器", tagline: "实时测试正则表达式并高亮匹配结果。", longDesc: "输入正则表达式和测试文本，即时查看匹配结果。", url: "#", mark: "REGEX", badge: "内置", category: "通用工具", group: "文本与开发", platform: ["Web"], year: "2026", status: "inline", inlineType: "regex", needsNet: false, color: "#8b5cf6" },
  { name: "JSON 格式化", tagline: "美化、压缩并校验 JSON 格式。", longDesc: "纯浏览器本地运行。支持格式化美化与单行压缩。", url: "#", mark: "JSON", badge: "内置", category: "通用工具", group: "文本与开发", platform: ["Web"], year: "2026", status: "inline", inlineType: "json", needsNet: false, color: "#0ea5e9" },
  { name: "HTML 预览", tagline: "粘贴 HTML 代码实时预览，支持全屏。", longDesc: "渲染 HTML 并捕获 console 输出，支持全屏预览。", url: "#", mark: "HTML", badge: "内置", category: "通用工具", group: "文本与开发", platform: ["Web"], year: "2026", status: "inline", inlineType: "html-preview", needsNet: false, color: "#f97316" },
  { name: "UUID 生成器", tagline: "本地密码学安全 UUID 与短 ID 批量生成。", longDesc: "基于 Web Crypto API 生成不可预测的唯一标识。", url: "#", mark: "UUID", badge: "内置", category: "通用工具", group: "文本与开发", platform: ["Web"], year: "2026", status: "inline", inlineType: "uuid", needsNet: false, color: "#6366f1" },
  { name: "文本工具箱", tagline: "Base64、URL编码、大小写、字数统计等集合。", longDesc: "整合了常见的文本处理功能，一键完成复杂转换。", url: "#", mark: "TXT", badge: "内置", category: "通用工具", group: "文本与开发", platform: ["Web"], year: "2026", status: "inline", inlineType: "text-tools", needsNet: false, color: "#14b8a6" },
  { name: "进制转换器", tagline: "支持 2 ~ 36 进制任意互转。", longDesc: "输入数字并选择进制，实时输出其他进制结果。", url: "#", mark: "BASE", badge: "内置", category: "通用工具", group: "文本与开发", platform: ["Web"], year: "2026", status: "inline", inlineType: "base-conv", needsNet: false, color: "#64748b" },
  { name: "时间戳转换", tagline: "Unix 时间戳与日期互转。", longDesc: "无需打开新页面即可快速转换。", url: "#", mark: "TS", badge: "内置", category: "通用工具", group: "文本与开发", platform: ["Web"], year: "2026", status: "inline", inlineType: "timestamp", needsNet: false, color: "#0f766e" },
  { name: "密码生成器", tagline: "本地生成强密码，可定制长度与字符集。", longDesc: "基于 crypto.getRandomValues，纯本地生成。", url: "#", mark: "PWD", badge: "内置", category: "通用工具", group: "文本与开发", platform: ["Web"], year: "2026", status: "inline", inlineType: "password", needsNet: false, color: "#dc2626" },
  { name: "颜色转换器", tagline: "HEX / RGB / HSL 互转并实时预览。", longDesc: "输入 HEX 或 RGB 颜色值，即时转换其余格式并预览色块。", url: "#", mark: "CLR", badge: "内置", category: "通用工具", group: "文本与开发", platform: ["Web"], year: "2026", status: "inline", inlineType: "color-conv", needsNet: false, color: "#ec4899" },
  { name: "单位换算器", tagline: "长度、重量与温度单位实时互转。", longDesc: "涵盖米/千米/英里/英尺、千克/磅/吨与摄氏/华氏/开尔文。", url: "#", mark: "UNIT", badge: "内置", category: "通用工具", group: "文本与开发", platform: ["Web"], year: "2026", status: "inline", inlineType: "unit-conv", needsNet: false, color: "#65a30d" },
  { name: "人民币大写", tagline: "金额转财务大写，发票合同用。", longDesc: "输入数字金额，实时转换为标准中文大写金额。", url: "#", mark: "RMB", badge: "内置", category: "通用工具", group: "文本与开发", platform: ["Web"], year: "2026", status: "inline", inlineType: "rmb-upper", needsNet: false, color: "#b45309" },
  { name: "随机数生成器", tagline: "自定义范围与个数，支持去重。", longDesc: "纯本地生成指定范围的随机数，可选是否允许重复。", url: "#", mark: "RND", badge: "内置", category: "通用工具", group: "文本与开发", platform: ["Web"], year: "2026", status: "inline", inlineType: "rand-num", needsNet: false, color: "#7c3aed" },

  { name: "二维码生成器", tagline: "生成标准二维码、太阳码风格与条形码。", longDesc: "支持 QR Code 与条形码。依赖 CDN 库。", url: "#", mark: "QR", badge: "内置", category: "通用工具", group: "图像与媒体", platform: ["Web"], year: "2026", status: "inline", inlineType: "qrcode", needsNet: true, color: "#111827" },
  { name: "图片压缩", tagline: "纯本地 Canvas 图片压缩。", longDesc: "调整质量后立即压缩下载，不上传。", url: "#", mark: "IMG", badge: "内置", category: "通用工具", group: "图像与媒体", platform: ["Web"], year: "2026", status: "inline", inlineType: "image-compress", needsNet: false, color: "#2563eb" },
  { name: "九宫格切图", tagline: "一键将图片切为 9 块，适配社交媒体。", longDesc: "纯前端 Canvas 切割，生成 9 张下载图片。", url: "#", mark: "9X", badge: "内置", category: "通用工具", group: "图像与媒体", platform: ["Web"], year: "2026", status: "inline", inlineType: "grid9", needsNet: false, color: "#db2777" },
  { name: "图片拼图器", tagline: "将两张图片横向或纵向拼接。", longDesc: "纯前端处理两张图片，可自由选择拼接方向并下载。", url: "#", mark: "STITCH", badge: "内置", category: "通用工具", group: "图像与媒体", platform: ["Web"], year: "2026", status: "inline", inlineType: "image-stitch", needsNet: false, color: "#0891b2" },
  { name: "图片隐私清洗", tagline: "一键剥离图片中的 GPS 与设备信息。", longDesc: "用 Canvas 重绘剥离 EXIF 元数据。", url: "#", mark: "EXIF", badge: "内置", category: "通用工具", group: "图像与媒体", platform: ["Web"], year: "2026", status: "inline", inlineType: "exif", needsNet: false, color: "#4f46e5" },
  { name: "手持弹幕", tagline: "全屏滚动显示自定义文字。", longDesc: "演唱会、接机、社交媒体装 X 必备。", url: "#", mark: "TXT", badge: "内置", category: "通用工具", group: "图像与媒体", platform: ["Web"], year: "2026", status: "inline", inlineType: "danmaku", needsNet: false, color: "#e11d48" },

  { name: "全屏时钟/倒计时", tagline: "极简大屏时钟，支持倒计时。", longDesc: "全屏黑底白字，考研、自习必备。", url: "#", mark: "TIME", badge: "内置", category: "通用工具", group: "时间与生活", platform: ["Web"], year: "2026", status: "inline", inlineType: "clock-timer", needsNet: false, color: "#0f172a" },
  { name: "番茄时钟", tagline: "极简专注计时器。", longDesc: "25分钟工作，5分钟休息的番茄工作法。", url: "#", mark: "25", badge: "内置", category: "通用工具", group: "时间与生活", platform: ["Web"], year: "2026", status: "inline", inlineType: "pomodoro", needsNet: false, color: "#16a34a" },
  { name: "待办与打卡", tagline: "日历格子管理每日待办，同时一键打卡。", longDesc: "任务与习惯合一，数据保存在本地。", url: "#", mark: "TODO", badge: "内置", category: "通用工具", group: "时间与生活", platform: ["Web"], year: "2026", status: "inline", inlineType: "todo-board", needsNet: false, color: "#ca8a04" },
  { name: "随机抽奖机", tagline: "输入选项，随机抽取。", longDesc: "带滚动抽奖特效，支持多人/多选项。", url: "#", mark: "DICE", badge: "内置", category: "通用工具", group: "时间与生活", platform: ["Web"], year: "2026", status: "inline", inlineType: "random-picker", needsNet: false, color: "#9333ea" },
  { name: "2FA 识别器", tagline: "输入 otpauth 链接或上传二维码。", longDesc: "纯前端 TOTP 生成器。", url: "#", mark: "2FA", badge: "内置", category: "通用工具", group: "时间与生活", platform: ["Web"], year: "2026", status: "inline", inlineType: "totp", needsNet: true, color: "#334155" },

  { name: "duskaibox", tagline: "模仿游戏内剧情风格的AIchatUI。", longDesc: "v/s 圈层专属，高度还原游戏内对话体验的 AI 聊天界面。", url: "https://xigiy.github.io/duskaibox", mark: "DUSK", badge: "外链", category: "v/s", platform: ["Web"], year: "2026", status: "external", needsNet: true },
  { name: "v/s谱面模拟器", tagline: "模拟游戏内谱面展示与打击效果。", longDesc: "v/s 圈层专属测试工具。", url: "https://xigiy.github.io/linkdislink", mark: "SPECT", badge: "Test", category: "v/s", platform: ["Web"], year: "2026", status: "external", needsNet: true },

  { name: "还有第三关?", tagline: "一些难度较高的剧情理解测试题。", longDesc: "LXH 圈层，原暂定名 test3。", url: "https://xigiy.github.io/app/lxh/test3/", mark: "TEST", badge: "外链", category: "LXH", platform: ["Web"], year: "2026", status: "external", needsNet: true },
  { name: "妖生重开模拟器", tagline: "文字流放置游戏。", longDesc: "LXH 圈层。", url: "#", mark: "GAME", badge: "占位", category: "LXH", platform: ["Web"], year: "2026", status: "placeholder", needsNet: false },
  { name: "救出冬冬", tagline: "根据剧情改编的小型 3D 游戏。", longDesc: "LXH 圈层。", url: "#", mark: "3D", badge: "占位", category: "LXH", platform: ["Web"], year: "2026", status: "placeholder", needsNet: false },

  { name: "Zalith键位制作", tagline: "为Zalith启动器制作键位。", longDesc: "MC 圈层。为 Zalith 启动器制作键位。", url: "https://xigiy.github.io/zalith-keyboard-workshop/", mark: "KEY", badge: "Test", category: "MC", platform: ["Web"], year: "2026", status: "external", needsNet: true },

  { name: "梵星剧场播控器", tagline: "HTML 活动播放控制装置。", longDesc: "原创工具（MIT）。用于剧场活动的播放控制。", url: "https://xigiy.github.io/fanxing/", mark: "FX", badge: "外链", category: "原创外链", platform: ["Web"], year: "2026", status: "external", needsNet: true },
  { name: "洛天依AiUI", tagline: "内置人设的 AI 聊天 UI。", longDesc: "中V 圈层。代发，不对代码负任何责任。", url: "https://xigiy.github.io/brainthinking", mark: "AI", badge: "代发", category: "中V", platform: ["Web"], year: "2026", status: "external", needsNet: true }
];

/** 分类 → 主题映射（进文件夹时切换主题）*/
export const CATEGORY_THEME: Record<string, string> = {
  '通用工具': '通用工具',
  '原创外链': '原创外链',
  'v/s': 'v/s',
  'LXH': 'LXH',
  '中V': '中V',
  'MC': 'MC'
};

export const CATEGORIES = ['通用工具', '原创外链', 'v/s', 'LXH', '中V', 'MC'];
