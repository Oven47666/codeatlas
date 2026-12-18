import type { Element, ElementContent } from 'hast';
import { ArrowUpRight, Hash, Lightbulb, MessageCircleHeart, TriangleAlert } from 'lucide-react';
import { memo, useMemo, type ReactNode } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import type { PluggableList } from 'unified';
import { AnchorLink, AppLink } from '@/app/AppLink';
import { isBasicPython } from '@/features/lesson/python-support';
import { InlinePython } from '@/components/code/InlinePython';
import { CodeBlock } from '@/components/code/CodeBlock';
import { InlineTerm } from '@/components/lesson/Pedagogy';
import { Disclosure } from '@/components/ui/Disclosure';
import { isDeepDiveOpenByDefault } from '@/core/tracks';
import { remarkArticleDirectives } from '@/features/article/directives';
import { remarkHeadingIds } from '@/features/article/headings';
import { resolveCodeLanguage } from '@/features/highlight/highlighter';
import { cn } from '@/lib/cn';
import type { TrackId } from '@/types';

function hastText(nodes: readonly ElementContent[]): string {
  return nodes.map((node) => (node.type === 'text' ? node.value : node.type === 'element' ? hastText(node.children) : '')).join('');
}

function propertyString(node: Element | undefined, key: string): string | undefined {
  const value = node?.properties[key];
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.join(' ');
  return undefined;
}

/** 深入原理：MVP 轨道默认收起，全知识轨道默认展开。 */
function DeepDive({ title, track, children }: { title: string; track: TrackId; children: ReactNode }) {
  return (
    <Disclosure
      key={track}
      defaultOpen={isDeepDiveOpenByDefault(track)}
      className="not-prose my-6 rounded-lg border border-full/30 bg-full-soft/40"
      summaryClassName="px-4 py-3 rounded-lg"
      bodyClassName="prose prose-atlas max-w-none border-t border-full/20 px-5 pt-1 pb-4 text-[15px]"
      summary={
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="text-[12px] font-semibold text-full">深入原理</span>
          <span className="text-[14.5px] font-medium text-ink">{title || '展开阅读'}</span>
        </span>
      }
      aside={<span className="shrink-0 text-xs text-ink-faint">{track === 'mvp' ? '选读' : ''}</span>}
    >
      {children}
    </Disclosure>
  );
}

type CalloutKind = 'tip' | 'warning' | 'analogy';

const CALLOUT_STYLES: Record<CalloutKind, { box: string; title: string; icon: typeof Lightbulb; fallback: string }> = {
  tip: { box: 'border-accent/25 bg-accent-soft/50', title: 'text-accent', icon: Lightbulb, fallback: '提示' },
  warning: { box: 'border-eco/30 bg-eco-soft/60', title: 'text-eco', icon: TriangleAlert, fallback: '注意' },
  analogy: { box: 'border-mvp/30 bg-mvp-soft/45', title: 'text-mvp', icon: MessageCircleHeart, fallback: '打个比方' },
};

function Callout({ kind, title, children }: { kind: CalloutKind; title: string; children: ReactNode }) {
  const style = CALLOUT_STYLES[kind];
  const Icon = style.icon;
  return (
    <aside className={cn('not-prose my-6 rounded-lg border px-4 py-3', style.box)}>
      <p className={cn('flex items-center gap-2 text-[13.5px] font-semibold', style.title)}>
        <Icon size={16} aria-hidden />
        {title || style.fallback}
      </p>
      <div className="prose prose-atlas mt-1.5 max-w-none text-[14.5px] [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">{children}</div>
    </aside>
  );
}

function SmartLink({ href, children }: { href: string | undefined; children: ReactNode }) {
  if (!href) return <>{children}</>;
  if (href.startsWith('#')) return <AnchorLink id={decodeURIComponent(href.slice(1))}>{children}</AnchorLink>;
  if (href.startsWith('/')) {
    const [pathname = '/', hash] = href.split('#');
    return <AppLink to={{ pathname, ...(hash ? { hash } : {}) }}>{children}</AppLink>;
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-baseline gap-0.5">
      {children}
      <ArrowUpRight size={13} aria-label="（外部链接）" className="shrink-0 self-center" />
    </a>
  );
}

function HeadingAnchor({ id, children, level }: { id: string | undefined; children: ReactNode; level: 2 | 3 }) {
  const Tag = level === 2 ? 'h2' : 'h3';
  return (
    <Tag id={id} className="group relative">
      {children}
      {id && (
        <AnchorLink
          id={id}
          aria-label="本节链接"
          className="ml-1.5 inline-flex align-middle text-ink-faint no-underline opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        >
          <Hash size={level === 2 ? 17 : 15} aria-hidden />
        </AnchorLink>
      )}
    </Tag>
  );
}

/**
 * 知识页正文渲染：GFM 表格 + 容器指令（:::deep-dive / :::tip / :::warning / :::analogy）+ 行内生词 :term + 与目录一致的标题锚点。
 * 代码围栏交给 CodeBlock（行号、复制、双主题高亮），站内链接自动携带轨道与语言参数。
 */
export const MarkdownArticle = memo(function MarkdownArticle({
  markdown,
  reservedIds,
  track,
  lessonId,
}: {
  markdown: string;
  reservedIds: readonly string[];
  track: TrackId;
  /** 当前知识点：行内生词指回本课时不再显示“完整讲解”链接。 */
  lessonId?: string;
}) {
  // 标题 id 必须在指令转换之前分配，与 extractHeadings 看到的语法树保持一致。
  const remarkPlugins = useMemo<PluggableList>(
    () => [remarkGfm, remarkDirective, [remarkHeadingIds, { reservedIds }], remarkArticleDirectives],
    [reservedIds],
  );

  const components = useMemo<Components>(
    () => ({
      pre({ node }) {
        const code = node?.children.find((child): child is Element => child.type === 'element' && child.tagName === 'code');
        const className = propertyString(code, 'className') ?? '';
        const language = resolveCodeLanguage(/language-([\w+#-]+)/.exec(className)?.[1]);
        return (
          <div className="not-prose my-5">
            {language === 'python' && code && isBasicPython(hastText(code.children))
              ? <InlinePython key={hastText(code.children)} code={hastText(code.children).trimEnd()} />
              : <CodeBlock code={code ? hastText(code.children) : ''} language={language} />}
          </div>
        );
      },
      a({ href, children }) {
        return <SmartLink href={href}>{children}</SmartLink>;
      },
      h2({ node, children }) {
        return (
          <HeadingAnchor id={propertyString(node, 'id')} level={2}>
            {children}
          </HeadingAnchor>
        );
      },
      h3({ node, children }) {
        return (
          <HeadingAnchor id={propertyString(node, 'id')} level={3}>
            {children}
          </HeadingAnchor>
        );
      },
      span({ node, children, className }) {
        const termId = propertyString(node, 'dataTerm');
        if (termId !== undefined) return (
            <InlineTerm termId={termId} currentLessonId={lessonId}>
              {children}
            </InlineTerm>
          );
        return <span className={className}>{children}</span>;
      },
      table({ children }) {
        return (
          <div className="scrollbar-thin my-5 overflow-x-auto">
            <table className="my-0">{children}</table>
          </div>
        );
      },
      div({ node, children, className }) {
        const directive = propertyString(node, 'dataDirective');
        const title = propertyString(node, 'dataTitle') ?? '';
        if (directive === 'deep-dive') {
          return (
            <DeepDive title={title} track={track}>
              {children}
            </DeepDive>
          );
        }
        if (directive === 'tip' || directive === 'warning' || directive === 'analogy') {
          return (
            <Callout kind={directive} title={title}>
              {children}
            </Callout>
          );
        }
        return <div className={className}>{children}</div>;
      },
    }),
    [track, lessonId],
  );

  return (
    <div className="prose prose-atlas max-w-none text-[15.5px]">
      <Markdown remarkPlugins={remarkPlugins} components={components}>
        {markdown}
      </Markdown>
    </div>
  );
});
