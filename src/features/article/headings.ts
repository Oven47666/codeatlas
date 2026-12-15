import GithubSlugger from 'github-slugger';
import type { Heading, Root } from 'mdast';
import { toString } from 'mdast-util-to-string';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';

/**
 * 正文标题锚点：目录树、页内目录与 Markdown 渲染共用同一套 slug 规则，
 * 保证“目录里点到的锚点”与“页面上渲染出的 id”永远一致。
 */

export type HeadingDepth = 2 | 3;

export interface IArticleHeading {
  depth: HeadingDepth;
  text: string;
  id: string;
}

export interface IHeadingIdOptions {
  /** 已被页面固定区块占用的 id（如 `lesson-code`），正文标题与之重名时自动追加后缀。 */
  reservedIds?: readonly string[];
}

/** mdast → hast 转换时识别的节点附加数据（由 mdast-util-to-hast 约定）。 */
export interface IHastData {
  hName?: string;
  hProperties?: Record<string, string | number | boolean>;
}

/** 合并写入 hName / hProperties，不依赖 mdast-util-to-hast 的类型扩充。 */
export function setHastData(node: { data?: unknown }, data: IHastData): void {
  const target = node as { data?: IHastData };
  const previous = target.data ?? {};
  target.data = {
    ...previous,
    ...data,
    hProperties: { ...previous.hProperties, ...data.hProperties },
  };
}

/** 为 mdast 中所有 H2 及更深层级的标题分配 id，并返回 H2 / H3 目录项。 */
export function assignHeadingIds(tree: Root, options: IHeadingIdOptions = {}): IArticleHeading[] {
  const slugger = new GithubSlugger();
  for (const reserved of options.reservedIds ?? []) slugger.slug(reserved);

  const headings: IArticleHeading[] = [];
  visit(tree, 'heading', (node: Heading) => {
    if (node.depth < 2) return;
    const text = toString(node).trim();
    const id = slugger.slug(text || 'section');
    setHastData(node, { hProperties: { id } });
    if (node.depth === 2 || node.depth === 3) headings.push({ depth: node.depth, text, id });
  });
  return headings;
}

const headingParser = unified().use(remarkParse).use(remarkGfm).use(remarkDirective);

/** 从 Markdown 源码提取 H2 / H3 目录（不渲染）。 */
export function extractHeadings(markdown: string, options: IHeadingIdOptions = {}): IArticleHeading[] {
  const tree = headingParser.parse(markdown);
  return assignHeadingIds(tree, options);
}

/** remark 插件：渲染时为标题写入与 extractHeadings 相同的 id。 */
export function remarkHeadingIds(options: IHeadingIdOptions = {}) {
  return (tree: Root): void => {
    assignHeadingIds(tree, options);
  };
}
