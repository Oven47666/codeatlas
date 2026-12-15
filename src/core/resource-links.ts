import type { IResourceLink, ResourcePlatform } from '../types';

/**
 * 外部资料链接规则：防幻觉校验（Zod Schema）与资料卡片外链生成（UI）共用。
 */

interface ISearchEndpoint {
  readonly hosts: readonly string[];
  readonly path: string;
  readonly param: string;
}

/** 被认可的“平台标准搜索页”。needs_link 条目的 url 只能指向这些地址。 */
const SEARCH_ENDPOINTS: readonly ISearchEndpoint[] = [
  { hosts: ['search.bilibili.com'], path: '/all', param: 'keyword' },
  { hosts: ['www.youtube.com', 'youtube.com', 'm.youtube.com'], path: '/results', param: 'search_query' },
  { hosts: ['www.bing.com', 'cn.bing.com', 'bing.com'], path: '/search', param: 'q' },
  { hosts: ['www.google.com', 'google.com'], path: '/search', param: 'q' },
  { hosts: ['duckduckgo.com'], path: '/', param: 'q' },
];

/** 各平台生成搜索链接时使用的默认搜索页。 */
const DEFAULT_SEARCH_BY_PLATFORM: Record<ResourcePlatform, { origin: string; path: string; param: string }> = {
  bilibili: { origin: 'https://search.bilibili.com', path: '/all', param: 'keyword' },
  youtube: { origin: 'https://www.youtube.com', path: '/results', param: 'search_query' },
  website: { origin: 'https://www.bing.com', path: '/search', param: 'q' },
};

/** 指向具体视频 / 播放列表 / 频道主页的路径（这些 ID 最容易被编造）。 */
const YOUTUBE_DEEP_PATH = /^\/(?:watch|playlist|shorts\/|live\/|embed\/|@|channel\/|c\/|user\/)/;
const BILIBILI_DEEP_PATH = /^\/(?:video\/|bangumi\/|medialist\/|list\/|cheese\/|festival\/)/;

export function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

/** 合法的 https 绝对地址，且主机名包含点号（排除 `https://localhost` 之类）。 */
export function isHttpsUrl(value: string): boolean {
  const url = parseUrl(value);
  return url !== null && url.protocol === 'https:' && url.hostname.includes('.');
}

function isBilibiliHost(host: string): boolean {
  return host === 'bilibili.com' || host.endsWith('.bilibili.com') || host === 'b23.tv';
}

function isYoutubeHost(host: string): boolean {
  return (
    host === 'youtube.com' ||
    host.endsWith('.youtube.com') ||
    host === 'youtu.be' ||
    host === 'youtube-nocookie.com' ||
    host.endsWith('.youtube-nocookie.com')
  );
}

/** 根据 URL 判断所属平台；无法解析时返回 null。 */
export function detectPlatform(value: string): ResourcePlatform | null {
  const url = parseUrl(value);
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  if (isBilibiliHost(host)) return 'bilibili';
  if (isYoutubeHost(host)) return 'youtube';
  return 'website';
}

/** 是否为被认可的平台标准搜索页（且带非空关键词）。 */
export function isPlatformSearchUrl(value: string): boolean {
  const url = parseUrl(value);
  if (!url || url.protocol !== 'https:') return false;
  const host = url.hostname.toLowerCase();
  return SEARCH_ENDPOINTS.some(
    (endpoint) =>
      endpoint.hosts.includes(host) &&
      url.pathname === endpoint.path &&
      (url.searchParams.get(endpoint.param) ?? '').trim().length > 0,
  );
}

/** 是否指向具体视频、播放列表或频道（需要人工核验才能标记为 verified）。 */
export function isDeepPlatformLink(value: string): boolean {
  const url = parseUrl(value);
  if (!url) return false;
  const host = url.hostname.toLowerCase();
  if (host === 'b23.tv' || host === 'youtu.be') return true;
  if (host === 'space.bilibili.com' || host === 'player.bilibili.com') return true;
  if (isBilibiliHost(host)) return BILIBILI_DEEP_PATH.test(url.pathname);
  if (isYoutubeHost(host)) return YOUTUBE_DEEP_PATH.test(url.pathname);
  return false;
}

/** 生成平台标准搜索页链接。 */
export function buildPlatformSearchUrl(platform: ResourcePlatform, query: string): string {
  const endpoint = DEFAULT_SEARCH_BY_PLATFORM[platform];
  const url = new URL(endpoint.path, endpoint.origin);
  url.searchParams.set(endpoint.param, query.trim());
  return url.toString();
}

export type ResourceHrefKind = 'direct' | 'search';

export interface IResolvedResourceHref {
  href: string;
  /** direct = 已核验直链；search = 平台搜索页（needs_link 条目）。 */
  kind: ResourceHrefKind;
}

const BILIBILI_VIDEO_HOSTS = new Set(['www.bilibili.com', 'bilibili.com', 'm.bilibili.com']);
const BILIBILI_VIDEO_PATH = /^\/video\/(BV[0-9A-Za-z]{10})\/?$/;
const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * 内嵌播放地址：只有“人工核验过的具体视频直链”才能内嵌（needs_link 条目没有真实视频可播）。
 * B 站使用官方外链播放器，YouTube 使用 youtube-nocookie 域名；其余返回 null，只提供外部跳转。
 */
export function resolveEmbedUrl(
  resource: Pick<IResourceLink, 'status' | 'url' | 'platform' | 'verification'>,
): string | null {
  if (resource.status !== 'verified' || !resource.url || resource.verification?.method !== 'manual_review') return null;
  const url = parseUrl(resource.url);
  if (!url || url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase();

  if (resource.platform === 'bilibili') {
    const match = BILIBILI_VIDEO_HOSTS.has(host) ? BILIBILI_VIDEO_PATH.exec(url.pathname) : null;
    if (!match?.[1]) return null;
    const embed = new URL('https://player.bilibili.com/player.html');
    embed.searchParams.set('bvid', match[1]);
    const part = url.searchParams.get('p');
    if (part && /^\d+$/.test(part)) embed.searchParams.set('p', part);
    embed.searchParams.set('autoplay', '0');
    return embed.toString();
  }

  if (resource.platform === 'youtube') {
    let id: string | null = null;
    if (host === 'youtu.be') id = url.pathname.slice(1);
    else if ((host === 'www.youtube.com' || host === 'youtube.com' || host === 'm.youtube.com') && url.pathname === '/watch') {
      id = url.searchParams.get('v');
    }
    return id && YOUTUBE_VIDEO_ID.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }

  return null;
}

/** 资料卡片“打开”按钮的目标地址：verified 用直链，needs_link 用平台搜索页。 */
export function resolveResourceHref(
  resource: Pick<IResourceLink, 'status' | 'url' | 'platform' | 'searchQuery'>,
): IResolvedResourceHref | null {
  if (resource.status === 'verified' && resource.url) {
    return { href: resource.url, kind: 'direct' };
  }
  if (resource.url && isPlatformSearchUrl(resource.url)) {
    return { href: resource.url, kind: 'search' };
  }
  const query = resource.searchQuery?.trim();
  if (query) {
    return { href: buildPlatformSearchUrl(resource.platform, query), kind: 'search' };
  }
  return null;
}
