import {
  BookOpen,
  Boxes,
  CirclePlay,
  CodeXml,
  CornerDownLeft,
  FileText,
  FolderKanban,
  type LucideIcon,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { useAdapters } from '@/app/adapters-context';
import { useCatalog } from '@/app/catalog-context';
import { useAppNavigate, useUrlState } from '@/app/url-state';
import { Badge, LanguageBadge, TrackBadge } from '@/components/ui/Badge';
import type { ICatalogIndex } from '@/features/catalog/catalog-index';
import { SearchEngine, type ISearchResult, type MatchRange } from '@/features/search/search-engine';
import { buildArticleHeadingDocuments, buildSearchDocuments } from '@/features/search/search-index';
import { cn } from '@/lib/cn';
import { DIFFICULTY_LABELS, SEARCH_TYPE_LABELS } from '@/lib/labels';
import { ROUTES, searchTargetRoute, subjectPath } from '@/lib/routes';
import {
  DIFFICULTIES,
  SEARCH_CONTENT_TYPES,
  type Difficulty,
  type ISearchDocument,
  type ISearchFilters,
  type LanguageFilter,
  type SearchContentType,
  type TrackId,
} from '@/types';

const TYPE_ICONS: Record<SearchContentType, LucideIcon> = {
  article: BookOpen,
  library: Boxes,
  code: CodeXml,
  video: CirclePlay,
  doc: FileText,
  case: FolderKanban,
};

/** 正文标题文档懒加载后按目录缓存，整个会话只加载一次。 */
const headingDocsCache = new WeakMap<ICatalogIndex, Promise<ISearchDocument[]>>();

function toggleItem<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}

function Highlighted({ text, ranges }: { text: string; ranges: readonly MatchRange[] }) {
  if (ranges.length === 0) return <>{text}</>;
  const parts: ReactNode[] = [];
  let cursor = 0;
  ranges.forEach(([start, end]) => {
    if (start > cursor) parts.push(text.slice(cursor, start));
    parts.push(
      <mark key={start} className="rounded-sm bg-accent-soft px-px text-accent">
        {text.slice(start, end + 1)}
      </mark>,
    );
    cursor = end + 1;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <>{parts}</>;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full border px-2.5 py-0.5 text-xs whitespace-nowrap',
        active ? 'border-accent bg-accent-soft text-accent' : 'border-line text-ink-muted hover:border-line-strong hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-9 shrink-0 text-xs text-ink-faint">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

/**
 * Cmd/Ctrl + K 离线搜索：Fuse.js 模糊匹配 + 学科 / 轨道 / 内容类型 / 难度 / 语言组合筛选。
 * 关键词与资料语言写入 URL（?q= / ?lang=），刷新或分享链接后搜索状态不丢失。
 */
export function SearchDialog({ onClose }: { onClose: () => void }) {
  const index = useCatalog();
  const { content } = useAdapters();
  const { state, setUrlState } = useUrlState();
  const navigate = useAppNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const [headingDocs, setHeadingDocs] = useState<ISearchDocument[]>([]);
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [track, setTrack] = useState<TrackId | 'all'>(state.track === 'mvp' ? 'mvp' : 'all');
  const [contentTypes, setContentTypes] = useState<SearchContentType[]>([]);
  const [difficulties, setDifficulties] = useState<Difficulty[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const query = state.q;
  const { pathname } = useLocation();
  const [, area, subject, lesson] = pathname.split('/');
  const contextSubject = area === 'learn' ? subject : state.subject ?? undefined;
  const filters = useMemo<ISearchFilters>(
    () => ({ subjectIds, track, contentTypes, difficulties, language: state.lang }),
    [subjectIds, track, contentTypes, difficulties, state.lang],
  );

  // 首次打开时懒加载已发布正文，把 H2 / H3 小节加入索引。
  useEffect(() => {
    let pending = headingDocsCache.get(index);
    if (!pending) {
      pending = content
        .loadAllArticles()
        .then((articles) => buildArticleHeadingDocuments(index, articles))
        .catch(() => []);
      headingDocsCache.set(index, pending);
    }
    let cancelled = false;
    void pending.then((docs) => {
      if (!cancelled) setHeadingDocs(docs);
    });
    return () => {
      cancelled = true;
    };
  }, [index, content]);

  const engine = useMemo(() => new SearchEngine([...buildSearchDocuments(index), ...headingDocs]), [index, headingDocs]);

  const results = useMemo(() => engine.search(query, filters, 40, { subject: contextSubject, lesson }), [engine, query, filters, contextSubject, lesson]);
  const hiddenByTrack = useMemo(
    () => (results.length === 0 && filters.track !== 'all' && query.trim() ? engine.countWithoutTrack(query, filters) : 0),
    [engine, results.length, query, filters],
  );

  useEffect(() => setActiveIndex(0), [results]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    document.getElementById(`${listboxId}-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, listboxId]);

  const open = (result: ISearchResult): void => {
    onClose();
    navigate(searchTargetRoute(result.doc.target));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((value) => Math.min(value + 1, Math.max(results.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((value) => Math.max(value - 1, 0));
    } else if (event.key === 'Enter') {
      const result = results[activeIndex];
      if (result) {
        event.preventDefault();
        open(result);
      }
    }
  };

  const subjectName = (id: string): string => index.subjectById.get(id)?.name ?? id;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[8vh] sm:pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="搜索"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />
      <div className="relative flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-[0_24px_64px_-12px_rgba(15,20,30,0.35)]">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={18} className="shrink-0 text-ink-faint" aria-hidden />
          <input
            ref={inputRef}
            // 在提交阶段就获得焦点，紧接着 Ctrl/Cmd + K 输入的字符不会丢失。
            autoFocus
            value={query}
            onChange={(event) => setUrlState({ q: event.target.value }, { replace: true })}
            onKeyDown={onKeyDown}
            placeholder="搜索知识点、代码片段、视频、文档与案例"
            className="h-13 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-faint"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls={listboxId}
            aria-activedescendant={results.length > 0 ? `${listboxId}-${activeIndex}` : undefined}
            aria-autocomplete="list"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭搜索"
            className="inline-flex size-7 items-center justify-center rounded text-ink-faint hover:bg-subtle hover:text-ink"
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        <div className="space-y-2 border-b border-line px-4 py-3">
          <FilterRow label="学科">
            <Chip active={subjectIds.length === 0} onClick={() => setSubjectIds([])}>
              全部
            </Chip>
            {index.subjects.map((subject) => (
              <Chip
                key={subject.id}
                active={subjectIds.includes(subject.id)}
                onClick={() => setSubjectIds((list) => toggleItem(list, subject.id))}
              >
                {subject.name}
              </Chip>
            ))}
          </FilterRow>
          <FilterRow label="轨道">
            {(['all', 'mvp', 'full'] as const).map((value) => (
              <Chip key={value} active={track === value} onClick={() => setTrack(value)}>
                {value === 'all' ? '全部' : value === 'mvp' ? '最小要求' : '全知识'}
              </Chip>
            ))}
          </FilterRow>
          <FilterRow label="类型">
            {SEARCH_CONTENT_TYPES.map((type) => (
              <Chip key={type} active={contentTypes.includes(type)} onClick={() => setContentTypes((list) => toggleItem(list, type))}>
                {SEARCH_TYPE_LABELS[type]}
              </Chip>
            ))}
          </FilterRow>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <FilterRow label="难度">
              {DIFFICULTIES.map((difficulty) => (
                <Chip
                  key={difficulty}
                  active={difficulties.includes(difficulty)}
                  onClick={() => setDifficulties((list) => toggleItem(list, difficulty))}
                >
                  {DIFFICULTY_LABELS[difficulty]}
                </Chip>
              ))}
            </FilterRow>
            <FilterRow label="语言">
              {(['all', 'zh', 'en'] as const satisfies readonly LanguageFilter[]).map((lang) => (
                <Chip key={lang} active={state.lang === lang} onClick={() => setUrlState({ lang }, { replace: true })}>
                  {lang === 'all' ? '全部' : lang === 'zh' ? '中文' : '英文'}
                </Chip>
              ))}
            </FilterRow>
          </div>
        </div>

        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
          {query.trim() === '' ? (
            <div className="px-4 py-4">
              <p className="text-[13px] text-ink-faint">输入关键词开始搜索，中英文都可以，例如“装饰器”“GROUP BY”“pandas”。</p>
              <p className="mt-4 mb-2 text-xs text-ink-faint">快速跳转</p>
              <div className="flex flex-wrap gap-2">
                {index.subjects.map((subject) => (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(subjectPath(subject.id));
                    }}
                    className="rounded-md border border-line px-2.5 py-1 text-[13px] text-ink-muted hover:border-line-strong hover:text-ink"
                  >
                    {subject.name} 学习路线
                  </button>
                ))}
                {[
                  { to: ROUTES.cheatsheets, label: '速查表' },
                  { to: ROUTES.projects, label: '实战项目' },
                  { to: ROUTES.resources, label: '资源中心' },
                ].map((hub) => (
                  <button
                    key={hub.to}
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(hub.to);
                    }}
                    className="rounded-md border border-line px-2.5 py-1 text-[13px] text-ink-muted hover:border-line-strong hover:text-ink"
                  >
                    {hub.label}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-8 text-center text-[13.5px] text-ink-muted">
              <p>没有找到与「{query.trim()}」匹配的内容。</p>
              {hiddenByTrack > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setTrack('all');
                    inputRef.current?.focus();
                  }}
                  className="mt-3 text-accent hover:underline"
                >
                  当前只看{track === 'mvp' ? '最小要求' : '全知识'}轨道，切换到全部轨道可以看到 {hiddenByTrack} 条结果
                </button>
              ) : (
                <p className="mt-2 text-ink-faint">换一个更短的关键词，或者减少筛选条件再试试。</p>
              )}
            </div>
          ) : (
            <ul id={listboxId} role="listbox" aria-label="搜索结果" className="py-2">
              {results.map((result, position) => {
                const { doc } = result;
                const Icon = TYPE_ICONS[doc.contentType];
                const active = position === activeIndex;
                return (
                  <li
                    key={doc.id}
                    id={`${listboxId}-${position}`}
                    role="option"
                    aria-selected={active}
                    onMouseMove={() => setActiveIndex(position)}
                    onClick={() => open(result)}
                    className={cn('mx-2 flex cursor-pointer gap-3 rounded-lg px-3 py-2.5', active && 'bg-subtle')}
                  >
                    <Icon size={17} aria-hidden className={cn('mt-0.5 shrink-0', active ? 'text-accent' : 'text-ink-faint')} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[14px] font-medium text-ink">
                          <Highlighted text={doc.title} ranges={result.titleRanges} />
                        </span>
                        {active && <CornerDownLeft size={14} aria-hidden className="ml-auto shrink-0 text-ink-faint" />}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-[12.5px] text-ink-muted">{doc.excerpt}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge tone="neutral">{SEARCH_TYPE_LABELS[doc.contentType]}</Badge>
                        {doc.subjectIds.slice(0, 2).map((id) => (
                          <Badge key={id} tone="neutral">
                            {subjectName(id)}
                          </Badge>
                        ))}
                        {doc.tracks.length === 1 && doc.tracks[0] === 'full' && <TrackBadge track="full" />}
                        {doc.tracks.includes('mvp') && <TrackBadge track="mvp" />}
                        {doc.language && <LanguageBadge language={doc.language} />}
                        {doc.author && <span className="text-[11.5px] text-ink-faint">{doc.author}</span>}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="hidden items-center gap-4 border-t border-line px-4 py-2 text-[11.5px] text-ink-faint sm:flex">
          <span>
            <kbd className="font-sans">↑</kbd> <kbd className="font-sans">↓</kbd> 选择
          </span>
          <span>
            <kbd className="font-sans">Enter</kbd> 打开
          </span>
          <span>
            <kbd className="font-sans">Esc</kbd> 关闭
          </span>
          <span className="ml-auto">{query.trim() ? `${results.length} 条结果` : '全部内容均可离线搜索'}</span>
        </div>
      </div>
    </div>
  );
}
