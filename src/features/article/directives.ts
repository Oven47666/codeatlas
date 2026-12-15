import type { PhrasingContent, Root } from 'mdast';
import type { ContainerDirective, LeafDirective, TextDirective } from 'mdast-util-directive';
import { toString } from 'mdast-util-to-string';
import { visit } from 'unist-util-visit';
import { setHastData } from './headings';

/**
 * 正文指令语法（remark-directive）：
 *
 * ```md
 * :::deep-dive{title="虚拟环境是怎么生效的"}
 * 深入原理……
 * :::
 *
 * :::tip{title="提示标题"}      :::warning{title="注意"}
 *
 * :::analogy{title="打个比方"}
 * 先用生活中的例子讲明白……
 * :::
 *
 * 行内术语（前置知识补充）：:term[变量]{id=py-term-variable}
 * ```
 *
 * 指令被转换为 `<div data-directive="…" data-title="…">`，由 MarkdownArticle 映射为 React 组件。
 * 内容是纯数据，远程正文也不会在浏览器中执行任何代码。
 */
export const ARTICLE_DIRECTIVES = ['deep-dive', 'tip', 'warning', 'analogy'] as const;
export type ArticleDirective = (typeof ARTICLE_DIRECTIVES)[number];

export function isArticleDirective(name: string): name is ArticleDirective {
  return (ARTICLE_DIRECTIVES as readonly string[]).includes(name);
}

/** 行内术语指令名：`:term[显示文字]{id=术语ID}`，渲染为可展开的生词解释。 */
export const TERM_DIRECTIVE = 'term';

type AnyDirective = ContainerDirective | LeafDirective | TextDirective;

/** 未注册的行内 / 单行指令还原为原始文本，避免正文中“英文:单词”之类的写法被吞掉。 */
function literalText(node: AnyDirective): PhrasingContent {
  const prefix = node.type === 'textDirective' ? ':' : '::';
  const label = toString(node);
  return { type: 'text', value: `${prefix}${node.name}${label ? `[${label}]` : ''}` };
}

export function remarkArticleDirectives() {
  return (tree: Root): void => {
    visit(tree, (node, index, parent) => {
      if (node.type !== 'containerDirective' && node.type !== 'leafDirective' && node.type !== 'textDirective') return;
      const directive = node as AnyDirective;

      if (directive.type === 'containerDirective' && isArticleDirective(directive.name)) {
        const title = directive.attributes?.title ?? '';
        setHastData(directive, { hName: 'div', hProperties: { dataDirective: directive.name, dataTitle: title } });
        return;
      }

      if (directive.type === 'textDirective' && directive.name === TERM_DIRECTIVE) {
        const termId = directive.attributes?.id ?? '';
        setHastData(directive, { hName: 'span', hProperties: { dataTerm: termId } });
        return;
      }

      if (parent && typeof index === 'number') {
        if (directive.type === 'containerDirective') {
          // 未注册的容器指令：保留内部内容，作为普通区块渲染。
          setHastData(directive, { hName: 'div', hProperties: { dataDirective: 'unknown' } });
          return;
        }
        if (directive.type === 'leafDirective') {
          parent.children.splice(index, 1, { type: 'paragraph', children: [literalText(directive)] } as never);
          return;
        }
        parent.children.splice(index, 1, literalText(directive) as never);
      }
    });
  };
}
