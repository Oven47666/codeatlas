import type { z } from 'zod';
import type { ICaseStudy, IDirtyDataScenario, IEvaluationMetric } from '../case-study';
import type { IContentCatalog, ISubjectPackage } from '../catalog';
import type { ICheatsheetEntry, ICheatsheetSection } from '../cheatsheet';
import type { ICodeFile, ICodeSnippet, ICodeVariant, IPresetOutput, IResultTable } from '../code';
import type { IAiGuidance, IChecklistItem, IDebugChallenge, ILesson, IPitfall, IResourceRef } from '../lesson';
import type { IModule } from '../module';
import type {
  IApplicationLink,
  IDepthItem,
  IGlossaryTerm,
  IKnowledgeConnections,
  IKnowledgeLink,
  ILineNote,
  IPlainIntro,
} from '../pedagogy';
import type { IBookmark, ILessonProgress, INote, IProgressBackup, IProgressSnapshot } from '../progress';
import type { IResourceLink, IResourceVerification } from '../resource';
import type { IRunResult } from '../runner';
import type { ISubject } from '../subject';
import type { IUrlState } from '../url-state';
import type { caseStudySchema, dirtyDataScenarioSchema, evaluationMetricSchema } from './case-study.schema';
import type { contentCatalogSchema, subjectPackageSchema } from './catalog.schema';
import type { cheatsheetEntrySchema, cheatsheetSectionSchema } from './cheatsheet.schema';
import type {
  codeFileSchema,
  codeSnippetSchema,
  codeVariantSchema,
  presetOutputSchema,
  resultTableSchema,
} from './code.schema';
import type {
  aiGuidanceSchema,
  checklistItemSchema,
  debugChallengeSchema,
  lessonSchema,
  pitfallSchema,
  resourceRefSchema,
} from './lesson.schema';
import type { moduleSchema } from './module.schema';
import type {
  applicationLinkSchema,
  depthItemSchema,
  glossaryTermSchema,
  knowledgeConnectionsSchema,
  knowledgeLinkSchema,
  lineNoteSchema,
  plainIntroSchema,
} from './pedagogy.schema';
import type {
  bookmarkSchema,
  lessonProgressSchema,
  noteSchema,
  progressBackupSchema,
  progressSnapshotSchema,
} from './progress.schema';
import type { resourceLinkSchema, resourceVerificationSchema } from './resource.schema';
import type { remoteRunResponseSchema } from './runner.schema';
import type { subjectSchema } from './subject.schema';
import type { urlStateSchema } from './url-state.schema';

/**
 * 编译期契约检查：手写的 TypeScript 接口（可读、带注释）与 Zod Schema（运行时校验）
 * 必须字段集合相同、类型双向可赋值。任一侧漂移都会让 `tsc --noEmit` 直接报错，
 * 错误形如：Type 'false' does not satisfy the constraint 'true'。
 */
type MutuallyAssignable<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type SameKeys<A, B> = [keyof A] extends [keyof B] ? ([keyof B] extends [keyof A] ? true : false) : false;
type Matches<Schema extends z.ZodType, Interface> =
  MutuallyAssignable<z.infer<Schema>, Interface> extends true ? SameKeys<z.infer<Schema>, Interface> : false;
type Expect<T extends true> = T;

export type ContractChecks = [
  Expect<Matches<typeof subjectSchema, ISubject>>,
  Expect<Matches<typeof moduleSchema, IModule>>,
  Expect<Matches<typeof lessonSchema, ILesson>>,
  Expect<Matches<typeof pitfallSchema, IPitfall>>,
  Expect<Matches<typeof checklistItemSchema, IChecklistItem>>,
  Expect<Matches<typeof resourceRefSchema, IResourceRef>>,
  Expect<Matches<typeof aiGuidanceSchema, IAiGuidance>>,
  Expect<Matches<typeof debugChallengeSchema, IDebugChallenge>>,
  Expect<Matches<typeof glossaryTermSchema, IGlossaryTerm>>,
  Expect<Matches<typeof plainIntroSchema, IPlainIntro>>,
  Expect<Matches<typeof depthItemSchema, IDepthItem>>,
  Expect<Matches<typeof knowledgeLinkSchema, IKnowledgeLink>>,
  Expect<Matches<typeof applicationLinkSchema, IApplicationLink>>,
  Expect<Matches<typeof knowledgeConnectionsSchema, IKnowledgeConnections>>,
  Expect<Matches<typeof lineNoteSchema, ILineNote>>,
  Expect<Matches<typeof resourceLinkSchema, IResourceLink>>,
  Expect<Matches<typeof resourceVerificationSchema, IResourceVerification>>,
  Expect<Matches<typeof caseStudySchema, ICaseStudy>>,
  Expect<Matches<typeof dirtyDataScenarioSchema, IDirtyDataScenario>>,
  Expect<Matches<typeof evaluationMetricSchema, IEvaluationMetric>>,
  Expect<Matches<typeof cheatsheetSectionSchema, ICheatsheetSection>>,
  Expect<Matches<typeof cheatsheetEntrySchema, ICheatsheetEntry>>,
  Expect<Matches<typeof codeSnippetSchema, ICodeSnippet>>,
  Expect<Matches<typeof codeVariantSchema, ICodeVariant>>,
  Expect<Matches<typeof codeFileSchema, ICodeFile>>,
  Expect<Matches<typeof presetOutputSchema, IPresetOutput>>,
  Expect<Matches<typeof resultTableSchema, IResultTable>>,
  Expect<Matches<typeof subjectPackageSchema, ISubjectPackage>>,
  Expect<Matches<typeof contentCatalogSchema, IContentCatalog>>,
  Expect<Matches<typeof lessonProgressSchema, ILessonProgress>>,
  Expect<Matches<typeof bookmarkSchema, IBookmark>>,
  Expect<Matches<typeof noteSchema, INote>>,
  Expect<Matches<typeof progressSnapshotSchema, IProgressSnapshot>>,
  Expect<Matches<typeof progressBackupSchema, IProgressBackup>>,
  Expect<Matches<typeof remoteRunResponseSchema, Omit<IRunResult, 'simulated' | 'runnerId'>>>,
  Expect<Matches<typeof urlStateSchema, IUrlState>>,
];
