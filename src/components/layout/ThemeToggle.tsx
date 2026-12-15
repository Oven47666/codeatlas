import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '@/app/theme';

const NEXT_LABEL: Record<ThemePreference, string> = {
  light: '当前：浅色。点击切换为深色',
  dark: '当前：深色。点击切换为跟随系统',
  system: '当前：跟随系统。点击切换为浅色',
};

export function ThemeToggle() {
  const { preference, cycle } = useTheme();
  const Icon = preference === 'light' ? Sun : preference === 'dark' ? Moon : Monitor;
  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={NEXT_LABEL[preference]}
      title={NEXT_LABEL[preference]}
      className="inline-flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink"
    >
      <Icon size={17} aria-hidden />
    </button>
  );
}
