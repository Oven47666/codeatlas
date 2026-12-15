import { describe, expect, it } from 'vitest';
import { assembleCatalog } from '../../core/catalog';
import { makeDemoPackage } from '../../test-fixtures/demo-package';
import { LocalStaticProvider } from '../content/local-static-provider';
import { RemoteApiProvider } from '../content/remote-api-provider';
import type { FetchLike } from '../shared/http';

const ARTICLE = '## 核心概念\n\n变量是名字到对象的引用。\n';

function localProvider(packages: unknown[] = [makeDemoPackage()]) {
  return new LocalStaticProvider({
    packages,
    articleLoaders: { 'demo/articles/demo-basics.md': () => Promise.resolve(ARTICLE) },
  });
}

describe('LocalStaticProvider', () => {
  it('加载、排序并缓存内容目录', async () => {
    const provider = localProvider();
    const catalog = await provider.loadCatalog();
    expect(catalog.subjects.map((subject) => subject.id)).toEqual(['demo']);
    expect(catalog.lessons.map((lesson) => lesson.id)).toEqual([
      'demo-basics',
      'demo-loops',
      'demo-internals',
      'demo-ecosystem',
    ]);
    expect(await provider.loadCatalog()).toBe(catalog);
  });

  it('published 返回正文，planned 返回 null，不存在的知识点抛 NOT_FOUND', async () => {
    const provider = localProvider();
    expect(await provider.loadArticle('demo-basics')).toEqual({
      lessonId: 'demo-basics',
      contentPath: 'demo/articles/demo-basics.md',
      markdown: ARTICLE,
    });
    expect(await provider.loadArticle('demo-loops')).toBeNull();
    await expect(provider.loadArticle('nope')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect((await provider.loadAllArticles()).map((article) => article.lessonId)).toEqual(['demo-basics']);
  });

  it('published 正文文件缺失时报出具体路径', async () => {
    const provider = new LocalStaticProvider({ packages: [makeDemoPackage()], articleLoaders: {} });
    await expect(provider.loadArticle('demo-basics')).rejects.toThrow('content/demo/articles/demo-basics.md');
  });

  it('strict 模式拒绝不合契约的内容包并给出逐条明细', async () => {
    const broken = makeDemoPackage();
    (broken.lessons[1] as { prerequisites: string[] }).prerequisites = ['demo-missing'];
    await expect(localProvider([broken]).loadCatalog()).rejects.toMatchObject({
      code: 'INVALID_DATA',
      details: [expect.stringContaining('demo-missing')],
    });

    await expect(localProvider([{ subject: { id: 'x' } }]).loadCatalog()).rejects.toThrow('学科内容包 "x"不符合数据契约');
  });
});

describe('RemoteApiProvider（预留实现）', () => {
  function fakeFetch(routes: Record<string, () => Response>): { fetchImpl: FetchLike; calls: string[] } {
    const calls: string[] = [];
    const fetchImpl: FetchLike = (url) => {
      calls.push(url);
      const route = routes[url];
      return Promise.resolve(route ? route() : new Response('not found', { status: 404 }));
    };
    return { fetchImpl, calls };
  }

  it('从同构的 catalog.json 与 articles/ 读取并校验', async () => {
    const catalog = assembleCatalog([makeDemoPackage()]);
    const { fetchImpl, calls } = fakeFetch({
      'https://cdn.example.com/kb/catalog.json': () => Response.json(catalog),
      'https://cdn.example.com/kb/articles/demo/articles/demo-basics.md': () => new Response(ARTICLE),
    });
    const provider = new RemoteApiProvider({ baseUrl: 'https://cdn.example.com/kb', fetchImpl });

    expect((await provider.loadCatalog()).lessons).toHaveLength(4);
    expect((await provider.loadArticle('demo-basics'))?.markdown).toBe(ARTICLE);
    await provider.loadCatalog();
    expect(calls.filter((url) => url.endsWith('catalog.json'))).toHaveLength(1);
  });

  it('拒绝不兼容的契约版本，失败后允许重试', async () => {
    let version = 2;
    const { fetchImpl } = fakeFetch({
      'https://cdn.example.com/kb/catalog.json': () =>
        Response.json({ ...assembleCatalog([makeDemoPackage()]), schemaVersion: version }),
    });
    const provider = new RemoteApiProvider({ baseUrl: 'https://cdn.example.com/kb/', fetchImpl });
    await expect(provider.loadCatalog()).rejects.toMatchObject({ code: 'VERSION_MISMATCH' });
    version = 1;
    expect((await provider.loadCatalog()).subjects).toHaveLength(1);
  });

  it('网络错误转换为 AdapterError', async () => {
    const provider = new RemoteApiProvider({
      baseUrl: 'https://cdn.example.com/kb',
      fetchImpl: () => Promise.reject(new TypeError('Failed to fetch')),
    });
    await expect(provider.loadCatalog()).rejects.toMatchObject({ code: 'NETWORK' });
  });
});
