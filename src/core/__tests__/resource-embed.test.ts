import { describe, expect, it } from 'vitest';
import type { IResourceLink } from '../../types';
import { resolveEmbedUrl } from '../resource-links';

type EmbedInput = Pick<IResourceLink, 'status' | 'url' | 'platform' | 'verification'>;

const reviewed = { method: 'manual_review', checkedAt: '2026-12-14' } as const;

describe('resolveEmbedUrl', () => {
  it('人工核验过的 B 站视频生成官方外链播放器地址，并保留分 P', () => {
    const input: EmbedInput = {
      status: 'verified',
      platform: 'bilibili',
      url: 'https://www.bilibili.com/video/BV1aB4y1C7dE/?p=3',
      verification: reviewed,
    };
    const embed = new URL(resolveEmbedUrl(input) ?? 'https://invalid.example');
    expect(embed.origin).toBe('https://player.bilibili.com');
    expect(embed.searchParams.get('bvid')).toBe('BV1aB4y1C7dE');
    expect(embed.searchParams.get('p')).toBe('3');
    expect(embed.searchParams.get('autoplay')).toBe('0');
  });

  it('YouTube watch 与 youtu.be 链接都映射到 youtube-nocookie', () => {
    const base = { status: 'verified', platform: 'youtube', verification: reviewed } as const;
    expect(resolveEmbedUrl({ ...base, url: 'https://www.youtube.com/watch?v=abcdefghijk' })).toBe(
      'https://www.youtube-nocookie.com/embed/abcdefghijk',
    );
    expect(resolveEmbedUrl({ ...base, url: 'https://youtu.be/abcdefghijk' })).toBe(
      'https://www.youtube-nocookie.com/embed/abcdefghijk',
    );
  });

  it('needs_link、未人工核验或非视频页面一律不可内嵌', () => {
    expect(
      resolveEmbedUrl({ status: 'needs_link', platform: 'bilibili', url: 'https://search.bilibili.com/all?keyword=python' }),
    ).toBeNull();
    expect(
      resolveEmbedUrl({
        status: 'verified',
        platform: 'youtube',
        url: 'https://www.youtube.com/watch?v=abcdefghijk',
        verification: { method: 'official_site', checkedAt: '2026-12-14' },
      }),
    ).toBeNull();
    expect(
      resolveEmbedUrl({ status: 'verified', platform: 'youtube', url: 'https://www.youtube.com/@channel', verification: reviewed }),
    ).toBeNull();
    expect(
      resolveEmbedUrl({ status: 'verified', platform: 'website', url: 'https://cs50.harvard.edu/python/', verification: reviewed }),
    ).toBeNull();
  });
});
