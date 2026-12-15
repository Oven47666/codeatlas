import { CirclePlay, ExternalLink, FileText, Search, SquareTerminal, BookOpen, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { Badge, LanguageBadge } from '@/components/ui/Badge';
import { resolveEmbedUrl, resolveResourceHref } from '@/core/resource-links';
import { useOnline } from '@/hooks/use-online';
import { cn } from '@/lib/cn';
import { PLATFORM_LABELS, RESOURCE_TYPE_LABELS } from '@/lib/labels';
import type { IResourceLink, ResourcePlatform, ResourceType } from '@/types';

const TYPE_ICONS: Record<ResourceType, typeof BookOpen> = {
  video: CirclePlay,
  article: FileText,
  docs: BookOpen,
  interactive: SquareTerminal,
};

function localVideoSrc(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;
}

const SEARCH_LABELS: Record<ResourcePlatform, string> = {
  bilibili: '在 B 站搜索',
  youtube: '在 YouTube 搜索',
  website: '搜索网页',
};

const OPEN_LABELS: Record<ResourcePlatform, string> = {
  bilibili: '在 B 站打开',
  youtube: '在 YouTube 打开',
  website: '打开网站',
};

/** 外部跳转按钮：已核验直链显示“打开”，待核验条目打开平台搜索页并带上精准搜索词。 */
function OpenButton({ resource }: { resource: IResourceLink }) {
  const target = resolveResourceHref(resource);
  if (!target) return null;
  const isSearch = target.kind === 'search';
  return (
    <a
      href={target.href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-[13px] text-ink hover:border-line-strong"
      title={isSearch ? `链接尚未人工核验，将搜索：${resource.searchQuery ?? ''}` : target.href}
    >
      {isSearch ? <Search size={14} aria-hidden /> : <ExternalLink size={14} aria-hidden />}
      {isSearch ? SEARCH_LABELS[resource.platform] : OPEN_LABELS[resource.platform]}
    </a>
  );
}

/**
 * 资料卡片。视频默认只是信息卡：创作者、语言、建议观看片段、外部跳转；
 * 只有人工核验过的具体视频，且浏览器在线时，才提供“展开内嵌播放”，iframe 在点击后才创建。
 * 配置了 localVideoPath 时优先提供离线播放。
 */
export function ResourceCard({
  resource,
  focus,
  compact = false,
  highlighted = false,
  id,
}: {
  resource: IResourceLink;
  /** 本节建议观看片段 / 阅读章节。 */
  focus?: string | undefined;
  compact?: boolean;
  highlighted?: boolean;
  id?: string;
}) {
  const online = useOnline();
  const [player, setPlayer] = useState<'none' | 'embed' | 'local'>('none');
  const embedUrl = resource.type === 'video' ? resolveEmbedUrl(resource) : null;
  const Icon = TYPE_ICONS[resource.type];
  const needsLink = resource.status === 'needs_link';

  return (
    <article
      id={id}
      className={cn(
        'rounded-lg border bg-surface transition-[border-color,box-shadow]',
        highlighted ? 'border-accent shadow-[0_0_0_3px_var(--ca-accent-soft)]' : 'border-line',
      )}
    >
      <div className={cn('flex gap-3', compact ? 'p-3' : 'p-4')}>
        <span
          className={cn(
            'mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-md',
            resource.type === 'video' ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent',
          )}
          aria-hidden
        >
          <Icon size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-[14.5px] leading-snug font-semibold text-ink">{resource.title}</h3>
            <LanguageBadge language={resource.language} />
            {needsLink && (
              <Badge tone="eco" title="尚未找到可人工核验的具体链接，按钮会打开平台搜索页">
                待核验
              </Badge>
            )}
          </div>
          <p className="mt-1 text-[12.5px] text-ink-muted">
            {resource.author}
            <span className="mx-1.5 text-ink-faint">/</span>
            {PLATFORM_LABELS[resource.platform]}
            <span className="mx-1.5 text-ink-faint">/</span>
            {RESOURCE_TYPE_LABELS[resource.type]}
          </p>
          {focus && (
            <p className="mt-2 text-[13px] text-ink">
              <span className="text-ink-muted">建议{resource.type === 'video' ? '观看' : '阅读'}：</span>
              {focus}
            </p>
          )}
          {!compact && <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">{resource.reason}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <OpenButton resource={resource} />
            {resource.localVideoPath && player !== 'local' && (
              <button
                type="button"
                onClick={() => setPlayer('local')}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-2.5 text-[13px] font-medium text-white hover:opacity-90 dark:text-canvas"
              >
                <CirclePlay size={14} aria-hidden />
                播放本地视频
              </button>
            )}
            {embedUrl && player !== 'embed' && (
              <button
                type="button"
                disabled={!online}
                onClick={() => setPlayer('embed')}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] text-accent hover:bg-accent-soft disabled:cursor-not-allowed disabled:text-ink-faint disabled:hover:bg-transparent"
                title={online ? '在页面内加载第三方播放器' : '当前离线，无法加载在线播放器'}
              >
                {online ? <CirclePlay size={14} aria-hidden /> : <WifiOff size={14} aria-hidden />}
                {online ? '展开内嵌播放' : '离线中，无法内嵌播放'}
              </button>
            )}
            {player !== 'none' && (
              <button
                type="button"
                onClick={() => setPlayer('none')}
                className="inline-flex h-8 items-center rounded-md px-2.5 text-[13px] text-ink-muted hover:bg-subtle"
              >
                收起播放器
              </button>
            )}
          </div>
        </div>
      </div>
      {player === 'embed' && embedUrl && (
        <div className="aspect-video border-t border-line bg-black">
          <iframe
            src={embedUrl}
            title={resource.title}
            loading="lazy"
            className="size-full"
            allow="encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          />
        </div>
      )}
      {player === 'local' && resource.localVideoPath && (
        <div className="border-t border-line bg-black">
          <video src={localVideoSrc(resource.localVideoPath)} controls preload="metadata" className="aspect-video w-full">
            当前浏览器无法播放该视频文件。
          </video>
        </div>
      )}
    </article>
  );
}
