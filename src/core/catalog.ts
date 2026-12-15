import { CATALOG_SCHEMA_VERSION } from '../types';
import type { IContentCatalog, ISubjectPackage } from '../types';

const byOrder = <T extends { order: number; id: string }>(a: T, b: T): number =>
  a.order - b.order || a.id.localeCompare(b.id);

/**
 * 把若干学科内容包合并为全站内容目录，并给出稳定排序：
 * 学科按 order，模块按 order，知识点按（模块 order，知识点 order），速查分组按 order。
 * 纯函数：本地 Provider、校验脚本与测试共用。
 */
export function assembleCatalog(packages: readonly ISubjectPackage[]): IContentCatalog {
  const sortedPackages = [...packages].sort((a, b) => byOrder(a.subject, b.subject));

  return {
    schemaVersion: CATALOG_SCHEMA_VERSION,
    subjects: sortedPackages.map((pkg) => pkg.subject),
    modules: sortedPackages.flatMap((pkg) => [...pkg.modules].sort(byOrder)),
    lessons: sortedPackages.flatMap((pkg) => {
      const moduleOrder = new Map(pkg.modules.map((module) => [module.id, module.order]));
      return [...pkg.lessons].sort(
        (a, b) =>
          (moduleOrder.get(a.moduleId) ?? Number.MAX_SAFE_INTEGER) -
            (moduleOrder.get(b.moduleId) ?? Number.MAX_SAFE_INTEGER) || byOrder(a, b),
      );
    }),
    cases: sortedPackages.flatMap((pkg) => pkg.cases),
    cheatsheets: sortedPackages.flatMap((pkg) => [...pkg.cheatsheets].sort(byOrder)),
    resources: sortedPackages.flatMap((pkg) => pkg.resources),
    glossary: sortedPackages.flatMap((pkg) => pkg.glossary ?? []),
  };
}
