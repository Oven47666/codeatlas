import { describe, expect, it } from 'vitest';
import sqlPackage from '@content/sql/index';
import { SqlJsCodeRunner } from '../runner/sqljs-code-runner';
import type { ICodeVariant } from '@/types';

/**
 * 审阅报告第 2 节②④的回归测试：最小要求路线的每个 SQL 代码变体都必须声明运行方式，
 * 并且在浏览器同款 SQLite 沙盒中表现得和声明一致——
 * 可运行的必须成功；故意出错的必须因为声明的原因出错；只适用于其他数据库的不得在 SQLite 中执行。
 */
const runner = new SqlJsCodeRunner();
const mvpModules = new Set(sqlPackage.modules.filter((module) => module.track === 'mvp').map((module) => module.id));
const variants: { key: string; variant: ICodeVariant }[] = [];
for (const lesson of sqlPackage.lessons) {
  if (!mvpModules.has(lesson.moduleId) || lesson.priority !== 'core') continue;
  for (const snippet of lesson.codeSnippets) {
    for (const variant of snippet.variants) {
      if (variant.language === 'sql') variants.push({ key: `${lesson.id} / ${snippet.id}#${variant.id}`, variant });
    }
  }
}

describe('最小要求路线的 SQL 代码变体', () => {
  it('一共 65 个，全部声明了运行方式', () => {
    expect(variants).toHaveLength(65);
    const missing = variants.filter(({ variant }) => !variant.sqlRun).map(({ key }) => key);
    expect(missing).toEqual([]);
  });

  it.each(variants)('$key 的实际运行结果与声明一致', async ({ variant }) => {
    const spec = variant.sqlRun;
    if (!spec) throw new Error('缺少 sqlRun');
    const result = await runner.run({ language: 'sql', code: variant.code, originalCode: variant.code, sqlRun: spec });
    if (spec.mode === 'runnable') {
      expect(result.status, `${result.stderr}`).toBe('success');
    } else if (spec.mode === 'expected-error') {
      expect(result.status).toBe('error');
      expect(result.stderr).toContain(spec.expectedError);
    } else {
      expect(result.status).toBe('unsupported');
      expect(spec.databases?.length).toBeGreaterThan(0);
    }
  });
});
