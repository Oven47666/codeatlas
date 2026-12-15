import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

/** 写入剪贴板：优先使用异步剪贴板 API，不可用时（非安全上下文）回退到 execCommand。 */
async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 回退到下面的兼容方案
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  textarea.remove();
  return ok;
}

export function CopyButton({
  text,
  idleLabel = '复制',
  ariaIdleLabel = '复制代码',
  className,
}: {
  text: string;
  idleLabel?: string;
  ariaIdleLabel?: string;
  className?: string;
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (): Promise<void> => {
    const ok = await writeClipboard(text);
    setState(ok ? 'copied' : 'failed');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 1800);
  };

  const label = state === 'copied' ? '已复制' : state === 'failed' ? '复制失败' : idleLabel;
  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={state === 'idle' ? ariaIdleLabel : label}
      className={cn(
        'inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-ink-muted hover:bg-subtle hover:text-ink',
        state === 'copied' && 'text-mvp hover:text-mvp',
        state === 'failed' && 'text-danger hover:text-danger',
        className,
      )}
    >
      {state === 'copied' ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
      <span aria-live="polite">{label}</span>
    </button>
  );
}
