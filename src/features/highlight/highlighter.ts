import { createHighlighterCore, type HighlighterCore, type LanguageInput, type ThemedToken } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import type { CodeLanguage } from '@/types';

/**
 * 代码高亮（Shiki，细粒度按需加载）：
 * - 使用 JavaScript 正则引擎，不引入 Oniguruma WASM；
 * - 主题与语法包全部本地打包，每种语言是一个独立 chunk，首次用到时才加载；
 * - 输出 token 携带 --shiki-light / --shiki-dark 两套颜色，深浅主题切换无需重新高亮。
 */

type HighlightableLanguage = Exclude<CodeLanguage, 'text'>;

const LANGUAGE_LOADERS: Record<HighlightableLanguage, () => LanguageInput> = {
  python: () => import('shiki/langs/python.mjs'),
  sql: () => import('shiki/langs/sql.mjs'),
  bash: () => import('shiki/langs/bash.mjs'),
  shellsession: () => import('shiki/langs/shellsession.mjs'),
  powershell: () => import('shiki/langs/powershell.mjs'),
  javascript: () => import('shiki/langs/javascript.mjs'),
  typescript: () => import('shiki/langs/typescript.mjs'),
  jsx: () => import('shiki/langs/jsx.mjs'),
  tsx: () => import('shiki/langs/tsx.mjs'),
  json: () => import('shiki/langs/json.mjs'),
  yaml: () => import('shiki/langs/yaml.mjs'),
  toml: () => import('shiki/langs/toml.mjs'),
  ini: () => import('shiki/langs/ini.mjs'),
  dotenv: () => import('shiki/langs/dotenv.mjs'),
  html: () => import('shiki/langs/html.mjs'),
  css: () => import('shiki/langs/css.mjs'),
  markdown: () => import('shiki/langs/markdown.mjs'),
  java: () => import('shiki/langs/java.mjs'),
  go: () => import('shiki/langs/go.mjs'),
  rust: () => import('shiki/langs/rust.mjs'),
  c: () => import('shiki/langs/c.mjs'),
  cpp: () => import('shiki/langs/cpp.mjs'),
  csharp: () => import('shiki/langs/csharp.mjs'),
  dockerfile: () => import('shiki/langs/dockerfile.mjs'),
  diff: () => import('shiki/langs/diff.mjs'),
};

/** Markdown 代码围栏中常见的别名 → 引擎语言。 */
const LANGUAGE_ALIASES: Readonly<Record<string, CodeLanguage>> = {
  py: 'python',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  console: 'shellsession',
  ps1: 'powershell',
  js: 'javascript',
  ts: 'typescript',
  yml: 'yaml',
  md: 'markdown',
  env: 'dotenv',
  'c++': 'cpp',
  cs: 'csharp',
  txt: 'text',
  plaintext: 'text',
};

export function resolveCodeLanguage(raw: string | undefined): CodeLanguage {
  const key = (raw ?? '').trim().toLowerCase();
  if (key in LANGUAGE_LOADERS || key === 'text') return key as CodeLanguage;
  return LANGUAGE_ALIASES[key] ?? 'text';
}

const THEMES = { light: 'github-light', dark: 'github-dark' } as const;

let highlighterPromise: Promise<HighlighterCore> | null = null;
const loadedLanguages = new Map<HighlightableLanguage, Promise<void>>();

function getHighlighter(): Promise<HighlighterCore> {
  highlighterPromise ??= createHighlighterCore({
    themes: [import('shiki/themes/github-light.mjs'), import('shiki/themes/github-dark.mjs')],
    langs: [],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  });
  return highlighterPromise;
}

function ensureLanguage(highlighter: HighlighterCore, language: HighlightableLanguage): Promise<void> {
  let pending = loadedLanguages.get(language);
  if (!pending) {
    pending = highlighter.loadLanguage(LANGUAGE_LOADERS[language]());
    loadedLanguages.set(language, pending);
    pending.catch(() => loadedLanguages.delete(language));
  }
  return pending;
}

export type HighlightedLines = ThemedToken[][];

const CACHE_LIMIT = 200;
const tokenCache = new Map<string, Promise<HighlightedLines | null>>();

/**
 * 把代码切分为带双主题颜色的 token 行。纯文本或高亮失败时返回 null（调用方按纯文本渲染）。
 */
export function highlightCode(code: string, language: CodeLanguage): Promise<HighlightedLines | null> {
  if (language === 'text') return Promise.resolve(null);
  const key = `${language}\u0000${code}`;
  const cached = tokenCache.get(key);
  if (cached) return cached;

  const pending = (async (): Promise<HighlightedLines | null> => {
    try {
      const highlighter = await getHighlighter();
      await ensureLanguage(highlighter, language);
      return highlighter.codeToTokens(code, { lang: language, themes: THEMES, defaultColor: false }).tokens;
    } catch {
      return null;
    }
  })();

  if (tokenCache.size >= CACHE_LIMIT) {
    const oldest = tokenCache.keys().next().value;
    if (oldest !== undefined) tokenCache.delete(oldest);
  }
  tokenCache.set(key, pending);
  return pending;
}
