import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import {
  DIFFICULTY_LABELS,
  PRIORITY_LABELS,
  RESOURCE_LANGUAGE_LABELS,
  RESOURCE_LANGUAGE_NAMES,
  STABILITY_DESCRIPTIONS,
  STABILITY_LABELS,
  TRACK_SHORT_LABELS,
} from '@/lib/labels';
import type { Difficulty, KnowledgeStability, Priority, ResourceLanguage, TrackId } from '@/types';

/**
 * 徽章色板（与设计令牌对应）：
 * mvp = 翡翠绿（最小要求轨道 / 核心）；full = 紫（全知识 / 进阶）；eco = 琥珀（生态库）；
 * accent = 钴蓝（链接与当前状态）；neutral = 中性灰；danger = 错误。
 */
export type BadgeTone = 'mvp' | 'full' | 'eco' | 'accent' | 'neutral' | 'danger';

const TONE_CLASSES: Record<BadgeTone, string> = {
  mvp: 'bg-mvp-soft text-mvp',
  full: 'bg-full-soft text-full',
  eco: 'bg-eco-soft text-eco',
  accent: 'bg-accent-soft text-accent',
  neutral: 'bg-subtle text-ink-muted',
  danger: 'bg-danger-soft text-danger',
};

export function Badge({
  tone = 'neutral',
  children,
  className,
  title,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-px text-[11px] leading-[18px] font-medium whitespace-nowrap',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export const PRIORITY_TONES: Record<Priority, BadgeTone> = {
  core: 'mvp',
  advanced: 'full',
  ecosystem: 'eco',
};

/** 设计令牌中的颜色变量（给需要内联样式的轨道节点使用）。 */
export const PRIORITY_COLOR_VARS: Record<Priority, string> = {
  core: 'var(--ca-mvp)',
  advanced: 'var(--ca-full)',
  ecosystem: 'var(--ca-eco)',
};

export function TrackBadge({ track }: { track: TrackId }) {
  return <Badge tone={track === 'mvp' ? 'mvp' : 'full'}>{TRACK_SHORT_LABELS[track]}</Badge>;
}

/** 知识点级别：核心知识点显示为 MVP，其余显示进阶 / 生态库。 */
export function PriorityBadge({ priority, inMvp }: { priority: Priority; inMvp: boolean }) {
  if (priority === 'core' && inMvp) return <Badge tone="mvp">MVP</Badge>;
  return <Badge tone={PRIORITY_TONES[priority]}>{PRIORITY_LABELS[priority]}</Badge>;
}

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <Badge tone="neutral">{DIFFICULTY_LABELS[difficulty]}</Badge>;
}

export function LanguageBadge({ language }: { language: ResourceLanguage }) {
  return (
    <Badge tone={language === 'zh' ? 'accent' : 'neutral'} title={`${RESOURCE_LANGUAGE_NAMES[language]}资料`}>
      [{RESOURCE_LANGUAGE_LABELS[language]}]
    </Badge>
  );
}

export const STABILITY_TONES: Record<KnowledgeStability, BadgeTone> = {
  evergreen: 'mvp',
  evolving: 'accent',
  volatile: 'eco',
};

/** 知识保鲜度徽标：常青底层 / 演进生态 / 高频变动 + 可选复核月份。 */
export function StabilityBadge({
  stability = 'evergreen',
  lastVerifiedAt,
}: {
  stability?: KnowledgeStability | undefined;
  lastVerifiedAt?: string | undefined;
}) {
  const label = STABILITY_LABELS[stability];
  const text = lastVerifiedAt ? `${label} · ${lastVerifiedAt} 复核` : label;
  return (
    <Badge tone={STABILITY_TONES[stability]} title={STABILITY_DESCRIPTIONS[stability]}>
      {text}
    </Badge>
  );
}
