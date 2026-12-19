/**
 * 真实天气模块 —— 由用户在设置里填写 API。
 * 支持两种模式：
 *  1) open-meteo：免密钥，填城市名即可（地理编码 → 当前天气）
 *  2) custom：用户自定义 API URL + 温度字段路径 + 天气码字段路径
 * 结果缓存到 localStorage，失败时回退 null。
 */
import { bus, EVT } from './bus';

const KEY = 'vwos_weather';

export interface WeatherConfig {
  provider: 'none' | 'open-meteo' | 'custom';
  city: string;
  apiUrl: string;      // custom 模式完整 URL（可用 {city} 占位）
  tempPath: string;    // 如 "current.temperature_2m" 或 "main.temp"
  codePath: string;    // 天气码路径，可空
  unit: 'c' | 'f';
}
export interface WeatherData {
  temp: number;
  code?: number;
  desc?: string;
  city?: string;
  updated: number;
}

export const DEFAULT_WEATHER: WeatherConfig = {
  provider: 'none', city: '', apiUrl: '', tempPath: '', codePath: '', unit: 'c'
};

export function loadWeatherConfig(): WeatherConfig {
  try { return { ...DEFAULT_WEATHER, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return { ...DEFAULT_WEATHER }; }
}
export function saveWeatherConfig(c: WeatherConfig) { localStorage.setItem(KEY, JSON.stringify(c)); }

function getPath(obj: any, path: string): any {
  if (!path) return undefined;
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/** 天气码 → 描述（WMO code） */
export function weatherDesc(code?: number): string {
  if (code == null) return '';
  if (code === 0) return '晴';
  if ([1, 2].includes(code)) return '多云';
  if (code === 3) return '阴';
  if ([45, 48].includes(code)) return '雾';
  if ([51, 53, 55, 56, 57].includes(code)) return '毛毛雨';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return '雨';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '雪';
  if ([95, 96, 99].includes(code)) return '雷阵雨';
  return '';
}

/** 获取天气；返回 null 表示未配置或失败 */
export async function fetchWeather(): Promise<WeatherData | null> {
  const cfg = loadWeatherConfig();
  if (cfg.provider === 'none') return null;
  try {
    let temp: number | undefined, code: number | undefined, city = cfg.city;

    if (cfg.provider === 'open-meteo') {
      if (!cfg.city) return null;
      // 地理编码
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cfg.city)}&count=1&language=zh&format=json`;
      const geoRes = await fetch(geoUrl);
      const geo = await geoRes.json();
      const place = geo.results?.[0];
      if (!place) return null;
      const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code`;
      const wRes = await fetch(wUrl);
      const w = await wRes.json();
      temp = w.current?.temperature_2m;
      code = w.current?.weather_code;
      city = place.name;
    } else if (cfg.provider === 'custom') {
      if (!cfg.apiUrl || !cfg.tempPath) return null;
      const url = cfg.apiUrl.replace('{city}', encodeURIComponent(cfg.city || ''));
      const res = await fetch(url);
      const data = await res.json();
      temp = Number(getPath(data, cfg.tempPath));
      if (cfg.codePath) code = Number(getPath(data, cfg.codePath));
    }

    if (temp == null || isNaN(temp)) return null;
    if (cfg.unit === 'f') temp = Math.round((temp - 32) * 5 / 9);
    return { temp: Math.round(temp), code, desc: weatherDesc(code), city, updated: Date.now() };
  } catch {
    return null;
  }
}

/** 供 UI 调用：拉取并广播 */
export async function refreshWeather() {
  const data = await fetchWeather();
  bus.emit(EVT.WEATHER, data);
  return data;
}
