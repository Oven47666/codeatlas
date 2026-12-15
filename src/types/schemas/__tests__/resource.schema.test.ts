import { describe, expect, it } from 'vitest';
import { makeDemoResources } from '../../../test-fixtures/demo-package';
import type { IResourceLink } from '../../resource';
import { resourceLinkSchema } from '../resource.schema';

function messages(input: unknown): string[] {
  const result = resourceLinkSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

const [verifiedDocs, needsLinkVideo] = makeDemoResources() as [IResourceLink, IResourceLink];

describe('resourceLinkSchema：防幻觉规则', () => {
  it('接受官方文档 verified 条目与仅含搜索词的 needs_link 条目', () => {
    expect(messages(verifiedDocs)).toEqual([]);
    expect(messages(needsLinkVideo)).toEqual([]);
  });

  it('verified 必须提供 url', () => {
    const { url: _omitted, ...withoutUrl } = verifiedDocs;
    expect(messages(withoutUrl)).toContain('verified 资料必须提供真实可访问的 url');
  });

  it('needs_link 必须提供 searchQuery', () => {
    const { searchQuery: _omitted, ...withoutQuery } = needsLinkVideo;
    expect(messages(withoutQuery).join()).toContain('searchQuery');
  });

  it('needs_link 禁止填写编造的视频直链（BV 号）', () => {
    const result = messages({ ...needsLinkVideo, url: 'https://www.bilibili.com/video/BV1xx411c7mD' });
    expect(result.join()).toContain('禁止填写未核验的直链');
  });

  it('needs_link 允许指向平台标准搜索页', () => {
    const url = 'https://search.bilibili.com/all?keyword=%E9%BB%91%E9%A9%AC%20Python';
    expect(messages({ ...needsLinkVideo, url })).toEqual([]);
  });

  it('verified 的 YouTube 视频 / 频道链接必须经人工核验', () => {
    const youtube = {
      ...verifiedDocs,
      id: 'yt',
      type: 'video',
      platform: 'youtube',
      url: 'https://www.youtube.com/watch?v=abcdefghijk',
      verification: { method: 'official_site', checkedAt: '2026-12-14' },
    };
    expect(messages(youtube).join()).toContain('manual_review');
    expect(messages({ ...youtube, verification: { method: 'manual_review', checkedAt: '2026-12-14' } })).toEqual([]);
  });

  it('verified 不能指向搜索页', () => {
    const result = messages({ ...verifiedDocs, url: 'https://www.bing.com/search?q=python' });
    expect(result.join()).toContain('needs_link');
  });

  it('url 所属平台必须与 platform 一致', () => {
    const result = messages({ ...needsLinkVideo, url: 'https://www.youtube.com/results?search_query=python' });
    expect(result.join()).toContain('不一致');
  });

  it('只接受 https 链接', () => {
    expect(messages({ ...verifiedDocs, url: 'http://docs.python.org/3/' }).join()).toContain('https');
  });

  it('拒绝未知字段（拼写错误会被立刻发现）', () => {
    expect(messages({ ...verifiedDocs, serachQuery: 'typo' }).length).toBeGreaterThan(0);
  });

  it('本地视频只允许 video 类型且路径合法', () => {
    expect(messages({ ...needsLinkVideo, localVideoPath: 'videos/python/loops.mp4' })).toEqual([]);
    expect(messages({ ...needsLinkVideo, localVideoPath: '../secret.mp4' }).length).toBeGreaterThan(0);
    expect(messages({ ...verifiedDocs, localVideoPath: 'videos/python/loops.mp4' }).join()).toContain('type 为 video');
  });

  it('校验资料的 stability 与 lastVerifiedAt 字段', () => {
    expect(messages({ ...verifiedDocs, stability: 'evolving', lastVerifiedAt: '2026-12' })).toEqual([]);
    expect(messages({ ...verifiedDocs, lastVerifiedAt: '2026/12' }).join()).toContain('YYYY-MM');
  });
});
