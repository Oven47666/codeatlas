import { z } from 'zod';
import { checkCatalogIntegrity } from '../../core/catalog-integrity';
import { CATALOG_SCHEMA_VERSION } from '../catalog';
import { caseStudySchema } from './case-study.schema';
import { cheatsheetSectionSchema } from './cheatsheet.schema';
import { lessonSchema } from './lesson.schema';
import { moduleSchema } from './module.schema';
import { glossaryTermSchema } from './pedagogy.schema';
import { addIssue } from './primitives';
import { resourceLinkSchema } from './resource.schema';
import { subjectSchema } from './subject.schema';

const collectionsShape = {
  modules: z.array(moduleSchema),
  lessons: z.array(lessonSchema),
  cases: z.array(caseStudySchema),
  cheatsheets: z.array(cheatsheetSectionSchema),
  resources: z.array(resourceLinkSchema),
};

/** 单个学科内容包：字段级校验 + 包内 subjectId 一致性。 */
export const subjectPackageSchema = z
  .strictObject({
    subject: subjectSchema,
    ...collectionsShape,
    glossary: z.array(glossaryTermSchema).optional(),
  })
  .superRefine((pkg, ctx) => {
    const subjectId = pkg.subject.id;
    const expect = (actual: string, path: (string | number)[]): void => {
      if (actual !== subjectId) {
        addIssue(ctx, path, `subjectId 应为 "${subjectId}"（与所在内容包一致），实际为 "${actual}"`);
      }
    };
    pkg.modules.forEach((module, index) => expect(module.subjectId, ['modules', index, 'subjectId']));
    pkg.lessons.forEach((lesson, index) => expect(lesson.subjectId, ['lessons', index, 'subjectId']));
    pkg.cases.forEach((caseStudy, index) => expect(caseStudy.subjectId, ['cases', index, 'subjectId']));
    pkg.cheatsheets.forEach((section, index) => expect(section.subjectId, ['cheatsheets', index, 'subjectId']));
    pkg.glossary?.forEach((term, index) => expect(term.subjectId, ['glossary', index, 'subjectId']));
    pkg.resources.forEach((resource, index) => {
      if (!resource.subjectIds.includes(subjectId)) {
        addIssue(ctx, ['resources', index, 'subjectIds'], `定义在 "${subjectId}" 内容包中的资料必须在 subjectIds 中包含 "${subjectId}"`);
      }
    });
  });

/**
 * 全站内容目录：字段级校验 + 跨实体引用完整性（唯一性、死链、成环、轨道一致性）。
 * 只有 error 级问题会导致校验失败；warning 由 `npm run validate` 单独报告。
 */
export const contentCatalogSchema = z
  .strictObject({
    schemaVersion: z.literal(CATALOG_SCHEMA_VERSION),
    subjects: z.array(subjectSchema),
    ...collectionsShape,
    /** 早于术语表的远程目录没有此字段，按空表处理。 */
    glossary: z.array(glossaryTermSchema).default([]),
  })
  .superRefine((catalog, ctx) => {
    for (const issue of checkCatalogIntegrity(catalog)) {
      if (issue.severity === 'error') addIssue(ctx, issue.path, issue.message);
    }
  });
