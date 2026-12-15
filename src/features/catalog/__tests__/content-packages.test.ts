import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import pythonPackage from '@content/python/index';
import sqlPackage from '@content/sql/index';
import { assembleCatalog } from '../../../core/catalog';
import { checkCatalogIntegrity } from '../../../core/catalog-integrity';
import { subjectPackageSchema } from '../../../types/schemas/catalog.schema';
import { dedentCode } from '../../../types/define';
import { extractHeadings } from '../../article/headings';

/**
 * 内容回归测试：真实学科包必须通过与开发环境 strict 模式相同的两道校验。
 * 阶段 3 的 `npm run validate` 会在此基础上增加体量底线与正文指令检查。
 */
const packages = [pythonPackage, sqlPackage];

describe('content packages', () => {
  it.each(packages.map((pkg) => [pkg.subject.id, pkg] as const))('%s 包通过 Zod 契约校验', (_id, pkg) => {
    const parsed = subjectPackageSchema.safeParse(pkg);
    if (!parsed.success) {
      throw new Error(parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('\n'));
    }
    expect(parsed.success).toBe(true);
  });

  it('合并后的目录没有完整性错误', () => {
    const issues = checkCatalogIntegrity(assembleCatalog(packages)).filter((issue) => issue.severity === 'error');
    expect(issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`)).toEqual([]);
  });

  it('published 知识点的正文文件存在且包含 H2 标题', () => {
    const published = packages.flatMap((pkg) => pkg.lessons).filter((lesson) => lesson.contentStatus === 'published');
    expect(published.length).toBeGreaterThan(0);
    for (const lesson of published) {
      const path = fileURLToPath(new URL(`../../../../content/${lesson.contentPath ?? ''}`, import.meta.url));
      const markdown = readFileSync(path, 'utf8');
      expect(extractHeadings(markdown).filter((heading) => heading.depth === 2).length).toBeGreaterThan(0);
    }
  });
});

describe('dedentCode', () => {
  it('去除公共缩进与首尾空行，保留相对缩进', () => {
    expect(dedentCode('\n    a\n      b\n\n    c\n  ')).toBe('a\n  b\n\nc');
  });
});
