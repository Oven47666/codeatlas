import { useCallback, useEffect, useSyncExternalStore } from 'react';

/**
 * 主题：浅色 / 深色 / 跟随系统。偏好保存在 localStorage（键名与 index.html 中的首帧脚本一致），
 * 通过 <html class="dark"> 切换，所有颜色令牌随之变化。
 */
export const THEME_STORAGE_KEY = 'codeatlas:theme';
export const THEME_PREFERENCES = ['light', 'dark', 'system'] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

const listeners = new Set<() => void>();

function readPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return 'system';
  }
}

let currentPreference: ThemePreference = typeof window === 'undefined' ? 'system' : readPreference();

function systemPrefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyTheme(preference: ThemePreference): void {
  const dark = preference === 'dark' || (preference === 'system' && systemPrefersDark());
  document.documentElement.classList.toggle('dark', dark);
}

function setPreference(preference: ThemePreference): void {
  currentPreference = preference;
  try {
    if (preference === 'system') window.localStorage.removeItem(THEME_STORAGE_KEY);
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // 存储不可用时只在本次会话内生效
  }
  applyTheme(preference);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSnapshot = (): ThemePreference => currentPreference;

export interface IThemeApi {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
  /** 浅色 → 深色 → 跟随系统 → 浅色 */
  cycle: () => void;
}

export function useTheme(): IThemeApi {
  const preference = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  // 跟随系统时，监听系统配色变化。
  useEffect(() => {
    if (preference !== 'system') return undefined;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (): void => applyTheme('system');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [preference]);

  const cycle = useCallback(() => {
    const order: readonly ThemePreference[] = THEME_PREFERENCES;
    const next = order[(order.indexOf(currentPreference) + 1) % order.length] ?? 'system';
    setPreference(next);
  }, []);

  return { preference, setPreference, cycle };
}
