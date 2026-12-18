import { z } from 'zod';
import {
  BACKUP_FORMAT,
  BOOKMARK_KINDS,
  COMPLETION_SOURCES,
  LESSON_STATUSES,
  PROGRESS_SCHEMA_VERSION,
} from '../progress';
import { addIssue, entityIdSchema, isoDateTimeSchema, reportDuplicates } from './primitives';

/**
 * 进度相关 Schema 使用 z.object（忽略未知字段）而非 strictObject，
 * 让同一 schemaVersion 内新增的可选字段不会导致旧数据导入失败。
 */

export const lessonProgressSchema = z
  .object({
    lessonId: entityIdSchema,
    status: z.enum(LESSON_STATUSES),
    checkedItemIds: z.array(entityIdSchema),
    completionSource: z.enum(COMPLETION_SOURCES).nullable(),
    completedAt: isoDateTimeSchema.nullable(),
    updatedAt: isoDateTimeSchema,
  })
  .superRefine((progress, ctx) => {
    const completed = progress.status === 'completed';
    if (completed && (progress.completionSource === null || progress.completedAt === null)) {
      addIssue(ctx, ['status'], 'completed 状态必须同时记录 completionSource 与 completedAt');
    }
    if (!completed && (progress.completionSource !== null || progress.completedAt !== null)) {
      addIssue(ctx, ['status'], '未完成状态下 completionSource 与 completedAt 必须为 null');
    }
    reportDuplicates(ctx, ['checkedItemIds'], progress.checkedItemIds, '已勾选自检项');
  });

export const bookmarkSchema = z
  .object({
    key: z.string().min(1),
    kind: z.enum(BOOKMARK_KINDS),
    targetId: entityIdSchema,
    createdAt: isoDateTimeSchema,
    updatedAt: isoDateTimeSchema,
    deletedAt: isoDateTimeSchema.nullable(),
  })
  .superRefine((bookmark, ctx) => {
    if (bookmark.key !== `${bookmark.kind}:${bookmark.targetId}`) {
      addIssue(ctx, ['key'], `收藏 key 必须为 "${bookmark.kind}:${bookmark.targetId}"`);
    }
  });

export const noteSchema = z.object({
  lessonId: entityIdSchema,
  content: z.string().max(100_000, '单篇笔记不能超过 100000 个字符'),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
});

export const progressSnapshotSchema = z
  .object({
    schemaVersion: z.literal(PROGRESS_SCHEMA_VERSION),
    lessons: z.record(z.string(), lessonProgressSchema),
    visits: z.record(z.string(), isoDateTimeSchema),
    // 旧版本的快照与备份没有这个字段，读取时视为空
    reading: z.record(z.string(), z.number().int().min(0).max(100)).default({}),
    reviews: z.record(entityIdSchema, z.object({
      stage: z.number().int().min(0).max(4),
      mistakes: z.number().int().nonnegative(),
      due: isoDateTimeSchema.nullable(),
      starred: z.boolean(),
      updatedAt: isoDateTimeSchema,
    })).default({}),
    bookmarks: z.record(z.string(), bookmarkSchema),
    notes: z.record(z.string(), noteSchema),
    updatedAt: isoDateTimeSchema,
  })
  .superRefine((snapshot, ctx) => {
    for (const [key, progress] of Object.entries(snapshot.lessons)) {
      if (progress.lessonId !== key) addIssue(ctx, ['lessons', key, 'lessonId'], `记录键 "${key}" 与 lessonId 不一致`);
    }
    for (const [key, bookmark] of Object.entries(snapshot.bookmarks)) {
      if (bookmark.key !== key) addIssue(ctx, ['bookmarks', key, 'key'], `记录键 "${key}" 与收藏 key 不一致`);
    }
    for (const [key, note] of Object.entries(snapshot.notes)) {
      if (note.lessonId !== key) addIssue(ctx, ['notes', key, 'lessonId'], `记录键 "${key}" 与 lessonId 不一致`);
    }
  });

export const progressBackupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  schemaVersion: z.literal(PROGRESS_SCHEMA_VERSION),
  exportedAt: isoDateTimeSchema,
  app: z.object({
    name: z.string().min(1),
    version: z.string().min(1),
  }),
  data: progressSnapshotSchema,
});
