import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { highlightCode, type HighlightedLines } from '@/features/highlight/highlighter';
import { cn } from '@/lib/cn';
import { codeLanguageName } from '@/lib/labels';
import type { CodeLanguage } from '@/types';
import { CopyButton } from './CopyButton';

const pythonHints = new Map(Object.entries({
  join: 'str.join · 用点号前的字符串连接括号里的各项，返回 str',
  split: 'str.split · 将文本切成字符串列表 list', strip: 'str.strip · 去掉两端的字符，返回 str',
  startswith: 'str.startswith · 检查前缀，返回 bool', find: 'str.find · 返回位置，没找到时为 -1',
  print: 'print · 内置输出函数，返回 None', len: 'len · 数一数有几个元素，返回 int',
  cities: 'cities · 城市名称变量，注意检查它是字符串还是列表', replace: 'str.replace · 替换文本，返回 str',
  float: 'float · 转为浮点数', int: 'int · 转为整数', str: 'str · 字符串类型',
  range: 'range · 起点包含在内，终点不包含', return: 'return · 结束函数并返回结果',
  '.': '点号 · 访问左侧对象的属性或方法', '(': '圆括号 · 调用时在这里传入参数',
}));
function tokenHint(text: string) {
  return pythonHints.get(text.trim()) ?? (text.includes('", "') ? '分隔符 · 逗号后还有一个空格' : undefined);
}

function useHighlightedLines(code: string, language: CodeLanguage): HighlightedLines | null {
  const [result, setResult] = useState<{ key: string; lines: HighlightedLines | null } | null>(null);
  const key = `${language}\u0000${code}`;

  useEffect(() => {
    let cancelled = false;
    void highlightCode(code, language).then((lines) => {
      if (!cancelled) setResult({ key, lines });
    });
    return () => {
      cancelled = true;
    };
  }, [code, language, key]);

  return result?.key === key ? result.lines : null;
}

/**
 * 代码块：语言标识、文件名、行号、行高亮、一键复制。
 * Shiki 异步加载完成前先按纯文本渲染同样的布局，加载后原位替换为高亮 token，不产生布局跳动。
 */
export function CodeBlock({
  code,
  language,
  filename,
  highlightLines,
  showLineNumbers = true,
  toolbar,
  className,
  bare = false,
}: {
  code: string;
  language: CodeLanguage;
  filename?: string | undefined;
  highlightLines?: readonly number[] | undefined;
  showLineNumbers?: boolean;
  /** 标题栏右侧额外按钮（例如“模拟运行”）。 */
  toolbar?: ReactNode;
  className?: string;
  /** 无外框：嵌入标签页或分栏时由外层容器提供边框。 */
  bare?: boolean;
}) {
  const source = code.replace(/\n$/, '');
  const tokens = useHighlightedLines(source, language);
  const plainLines = useMemo(() => source.split('\n'), [source]);
  const highlighted = useMemo(() => new Set(highlightLines ?? []), [highlightLines]);
  const lineCount = tokens?.length ?? plainLines.length;
  const gutterWidth = `${String(lineCount).length + 1.5}ch`;

  return (
    <div className={cn('overflow-hidden bg-code', !bare && 'rounded-lg border border-line', className)}>
      <div className="flex min-h-9 flex-wrap items-center gap-1 border-b border-line py-1 pr-1.5 pl-3">
        <span className="rounded bg-subtle px-1.5 py-px text-[11px] font-medium text-ink-muted">{codeLanguageName(language)}</span>
        {filename && <span className="truncate font-mono text-xs text-ink-muted">{filename}</span>}
        <span className="ml-auto flex flex-wrap items-center gap-1">
          {toolbar}
          <CopyButton text={source} />
        </span>
      </div>
      <pre className="scrollbar-thin overflow-x-auto py-3 font-mono text-[13px] leading-[1.7]" tabIndex={0}>
        <code className="grid min-w-max">
          {(tokens ?? plainLines).map((line, position) => {
            const lineNumber = position + 1;
            const isHighlighted = highlighted.has(lineNumber);
            return (
              <span
                key={position}
                className={cn(
                  'flex pr-4',
                  isHighlighted ? 'bg-accent-soft shadow-[inset_2px_0_0_var(--ca-accent)]' : '',
                  !showLineNumbers && 'pl-4',
                )}
              >
                {showLineNumbers && (
                  <span
                    aria-hidden
                    className={cn('shrink-0 pr-4 text-right select-none', isHighlighted ? 'text-accent' : 'text-ink-faint')}
                    style={{ width: `calc(${gutterWidth} + 1rem)` }}
                  >
                    {lineNumber}
                  </span>
                )}
                <span className="whitespace-pre">
                  {typeof line === 'string'
                    ? line || ' '
                    : line.length === 0
                      ? ' '
                      : line.map((token, tokenIndex) => (
                          <span key={tokenIndex} className="code-token" title={language === 'python' ? tokenHint(token.content) : undefined} style={token.htmlStyle as CSSProperties | undefined}>
                            {token.content}
                          </span>
                        ))}
                </span>
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
}
