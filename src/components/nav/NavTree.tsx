import { ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { matchPath, useLocation } from 'react-router';
import { useProgressSnapshot } from '@/app/adapters-context';
import { AnchorLink, AppLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { useActiveOutline } from '@/app/outline-context';
import { useUrlState } from '@/app/url-state';
import { PRIORITY_COLOR_VARS, PRIORITY_TONES } from '@/components/ui/Badge';
import { describeProgress, ProgressMeter } from '@/components/progress/ProgressMeter';
import { StationDot } from '@/components/ui/StationDot';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import { buildNavTree, type INavLesson, type INavModule, type INavSubject } from '@/features/nav/nav-tree';
import { useActiveHeading } from '@/hooks/use-active-heading';
import { cn } from '@/lib/cn';
import { PRIORITY_LABELS } from '@/lib/labels';
import { lessonPath, subjectPath } from '@/lib/routes';
import type { TrackId } from '@/types';

/**
 * 多级目录树：学科 → 模块 → 知识点 → 当前知识页的 H2/H3 锚点。
 * 每个模块是一段“轨道”，知识点是轨道上的站点；已完成的站点之后的轨道段会被点亮。
 */
export function NavTree({ onNavigate }: { onNavigate?: () => void }) {
  const index = useCatalog();
  const snapshot = useProgressSnapshot();
  const { state } = useUrlState();
  const { pathname } = useLocation();
  const activeSlug = matchPath('/learn/:subjectId/:lessonSlug', pathname)?.params.lessonSlug ?? null;

  const tree = useMemo(() => buildNavTree(index, state.track, snapshot), [index, state.track, snapshot]);

  const [expandedSubjects, setExpandedSubjects] = useState<ReadonlySet<string>>(
    () => new Set(state.subject ? [state.subject] : tree.slice(0, 1).map((item) => item.subject.id)),
  );
  const [collapsedModules, setCollapsedModules] = useState<ReadonlySet<string>>(() => new Set());

  // 进入某个学科时自动展开它。
  useEffect(() => {
    const subject = state.subject;
    if (!subject) return;
    setExpandedSubjects((previous) => (previous.has(subject) ? previous : new Set([...previous, subject])));
  }, [state.subject]);

  const toggle = (setter: typeof setExpandedSubjects, id: string): void => {
    setter((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <nav aria-label="知识目录" className="text-[13.5px]">
      <ul className="space-y-1">
        {tree.map((item) => (
          <SubjectNode
            key={item.subject.id}
            item={item}
            track={state.track}
            expanded={expandedSubjects.has(item.subject.id)}
            onToggle={() => toggle(setExpandedSubjects, item.subject.id)}
            collapsedModules={collapsedModules}
            onToggleModule={(id) => toggle(setCollapsedModules, id)}
            activeSlug={item.subject.id === state.subject ? activeSlug : null}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
    </nav>
  );
}

function SubjectNode({
  item,
  track,
  expanded,
  onToggle,
  collapsedModules,
  onToggleModule,
  activeSlug,
  onNavigate,
}: {
  item: INavSubject;
  track: TrackId;
  expanded: boolean;
  onToggle: () => void;
  collapsedModules: ReadonlySet<string>;
  onToggleModule: (id: string) => void;
  activeSlug: string | null;
  onNavigate: (() => void) | undefined;
}) {
  const { subject } = item;
  return (
    <li>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-label={`${expanded ? '收起' : '展开'} ${subject.name}`}
          className="inline-flex size-7 items-center justify-center rounded text-ink-faint hover:bg-subtle hover:text-ink"
        >
          <ChevronRight size={15} aria-hidden className={cn('transition-transform', expanded && 'rotate-90')} />
        </button>
        <AppLink
          to={subjectPath(subject.id)}
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-2 rounded py-1 pr-2 font-semibold text-ink hover:text-accent"
        >
          <SubjectIcon name={subject.icon} size={16} className="shrink-0 text-ink-muted" />
          <span className="truncate">{subject.name}</span>
          <span className="ml-auto text-xs font-normal text-ink-faint tabular-nums" title="已完成 / 本路线知识点数">
            {item.completed}/{item.totalLessons}
          </span>
        </AppLink>
      </div>
      <div className="mt-0.5 mb-1 ml-8 flex items-center gap-2 pr-2" title={describeProgress({ total: item.totalLessons, ...item })}>
        <ProgressMeter total={item.totalLessons} opened={item.opened} readThrough={item.readThrough} completed={item.completed} className="h-1 flex-1" />
        <span className="shrink-0 text-[11px] text-ink-faint tabular-nums">看过 {item.opened}</span>
      </div>
      {expanded && (
        <ul className="mt-1 mb-3 space-y-3 pl-3">
          {item.modules.map((moduleItem) => (
            <ModuleNode
              key={moduleItem.module.id}
              item={moduleItem}
              subjectId={subject.id}
              track={track}
              collapsed={collapsedModules.has(moduleItem.module.id)}
              onToggle={() => onToggleModule(moduleItem.module.id)}
              activeSlug={activeSlug}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function ModuleNode({
  item,
  subjectId,
  track,
  collapsed,
  onToggle,
  activeSlug,
  onNavigate,
}: {
  item: INavModule;
  subjectId: string;
  track: TrackId;
  collapsed: boolean;
  onToggle: () => void;
  activeSlug: string | null;
  onNavigate: (() => void) | undefined;
}) {
  const containsActive = activeSlug !== null && item.lessons.some((lessonItem) => lessonItem.lesson.slug === activeSlug);
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={!collapsed}
        className="group flex w-full items-center gap-1.5 rounded px-1 py-0.5 text-left"
      >
        <ChevronRight
          size={13}
          aria-hidden
          className={cn('shrink-0 text-ink-faint transition-transform', !collapsed && 'rotate-90')}
        />
        <span
          title={item.module.title}
          className={cn(
            'min-w-0 flex-1 truncate text-[12.5px] group-hover:text-ink',
            containsActive ? 'font-semibold text-ink' : 'font-medium text-ink-muted',
          )}
        >
          {item.module.title}
        </span>
        <span
          className="shrink-0 text-[11px] text-ink-faint tabular-nums"
          title={describeProgress({ total: item.lessons.length, ...item })}
        >
          {item.completed}/{item.lessons.length}
        </span>
      </button>
      {!collapsed && (
        <ol className="mt-0.5">
          {item.lessons.map((lessonItem, position) => (
            <LessonNode
              key={lessonItem.lesson.id}
              item={lessonItem}
              subjectId={subjectId}
              track={track}
              isLast={position === item.lessons.length - 1}
              active={lessonItem.lesson.slug === activeSlug}
              onNavigate={onNavigate}
            />
          ))}
        </ol>
      )}
    </li>
  );
}

const COMPACT_PRIORITY_CLASSES = {
  mvp: 'bg-mvp-soft text-mvp',
  full: 'bg-full-soft text-full',
  eco: 'bg-eco-soft text-eco',
  accent: 'bg-accent-soft text-accent',
  neutral: 'bg-subtle text-ink-muted',
  danger: 'bg-danger-soft text-danger',
} as const;

function LessonNode({
  item,
  subjectId,
  track,
  isLast,
  active,
  onNavigate,
}: {
  item: INavLesson;
  subjectId: string;
  track: TrackId;
  isLast: boolean;
  active: boolean;
  onNavigate: (() => void) | undefined;
}) {
  const { lesson, status, engagement, readPercent } = item;
  const color = PRIORITY_COLOR_VARS[lesson.priority];
  const showCompactTag = track === 'full' && !item.tracks.includes('mvp');

  return (
    <li className="relative pl-5">
      {/* 轨道段：连接到下一个站点；当前站点已完成时点亮 */}
      {!isLast && (
        <span
          aria-hidden
          className="absolute top-[18px] -bottom-[6px] left-[6px] w-0.5 rounded-full"
          style={{ background: status === 'completed' ? color : 'var(--ca-line)' }}
        />
      )}
      <StationDot engagement={engagement} readPercent={readPercent} color={color} size={14} className="absolute top-[7px] left-0" />
      <AppLink
        to={lessonPath(subjectId, lesson.slug)}
        onClick={onNavigate}
        title={lesson.title}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] leading-5 transition-colors',
          active ? 'bg-accent-soft font-medium text-accent' : 'text-ink-muted hover:bg-subtle hover:text-ink',
        )}
      >
        <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
        {showCompactTag && (
          <span
            className={cn(
              'shrink-0 rounded px-1 text-[10px] leading-4 font-medium',
              COMPACT_PRIORITY_CLASSES[PRIORITY_TONES[lesson.priority]],
            )}
          >
            {lesson.priority === 'ecosystem' ? '生态' : PRIORITY_LABELS[lesson.priority]}
          </span>
        )}
      </AppLink>
      {active && <LessonAnchors lessonId={lesson.id} onNavigate={onNavigate} />}
    </li>
  );
}

/** 当前知识页的锚点（来自页面发布的大纲）。 */
function LessonAnchors({ lessonId, onNavigate }: { lessonId: string; onNavigate: (() => void) | undefined }) {
  const outline = useActiveOutline();
  const items = outline?.lessonId === lessonId ? outline.items : [];
  const activeId = useActiveHeading(items.map((anchor) => anchor.id));
  if (items.length === 0) return null;
  return (
    <ul className="mt-1 mb-2 space-y-px border-l border-line pl-2 xl:hidden" aria-label="本页目录">
      {items.map((anchor) => (
        <li key={anchor.id}>
          <AnchorLink
            id={anchor.id}
            onClick={onNavigate}
            className={cn(
              'block truncate rounded py-0.5 pr-2 text-[12.5px]',
              anchor.level === 1 && 'pl-2',
              anchor.level === 2 && 'pl-4',
              anchor.level === 3 && 'pl-6',
              anchor.id === activeId ? 'text-accent' : 'text-ink-faint hover:text-ink',
            )}
          >
            {anchor.text}
          </AnchorLink>
        </li>
      ))}
    </ul>
  );
}
