import { z } from 'zod';
import { detectPlatform, isDeepPlatformLink, isPlatformSearchUrl } from '../../core/resource-links';
import {
  RESOURCE_LANGUAGES,
  RESOURCE_PLATFORMS,
  RESOURCE_STATUSES,
  RESOURCE_TYPES,
  VERIFICATION_METHODS,
} from '../common';
import { CONTENT_LIMITS, LOCAL_VIDEO_PATH_PATTERN } from '../rules';
import {
  addIssue,
  entityIdSchema,
  httpsUrlSchema,
  isoDateSchema,
  isoYearMonthSchema,
  optionalTextSchema,
  reportDuplicates,
  stabilitySchema,
  tagsSchema,
  textSchema,
} from './primitives';

export const resourceVerificationSchema = z.strictObject({
  method: z.enum(VERIFICATION_METHODS),
  checkedAt: isoDateSchema,
  note: optionalTextSchema,
});

/**
 * 外部资料 Schema，内置防幻觉规则（详见 IResourceLink 注释）。
 */
export const resourceLinkSchema = z
  .strictObject({
    id: entityIdSchema,
    title: textSchema,
    author: textSchema,
    language: z.enum(RESOURCE_LANGUAGES),
    type: z.enum(RESOURCE_TYPES),
    platform: z.enum(RESOURCE_PLATFORMS),
    subjectIds: z.array(entityIdSchema).min(1, '至少关联一个学科'),
    url: httpsUrlSchema.optional(),
    localVideoPath: z
      .string()
      .regex(LOCAL_VIDEO_PATH_PATTERN, '必须形如 videos/<目录>/<文件名>.mp4（相对 public/，仅限 ASCII 字符）')
      .optional(),
    searchQuery: z.string().trim().max(CONTENT_LIMITS.searchQueryMaxLength).optional(),
    reason: textSchema,
    status: z.enum(RESOURCE_STATUSES),
    stability: stabilitySchema.optional(),
    lastVerifiedAt: isoYearMonthSchema.optional(),
    tags: tagsSchema,
    verification: resourceVerificationSchema.optional(),
  })
  .superRefine((resource, ctx) => {
    reportDuplicates(ctx, ['subjectIds'], resource.subjectIds, '关联学科');

    if (resource.url !== undefined) {
      const urlPlatform = detectPlatform(resource.url);
      if (urlPlatform !== null && urlPlatform !== resource.platform) {
        addIssue(ctx, ['platform'], `url 属于 ${urlPlatform} 平台，与 platform "${resource.platform}" 不一致`);
      }
    }

    if (resource.platform !== 'website' && resource.type !== 'video') {
      addIssue(ctx, ['type'], `${resource.platform} 平台的资料 type 必须为 video`);
    }

    if (resource.localVideoPath !== undefined && resource.type !== 'video') {
      addIssue(ctx, ['localVideoPath'], '只有 type 为 video 的资料才能挂接本地视频');
    }

    if (resource.status === 'verified') {
      if (resource.url === undefined) {
        addIssue(ctx, ['url'], 'verified 资料必须提供真实可访问的 url');
        return;
      }
      if (isPlatformSearchUrl(resource.url)) {
        addIssue(ctx, ['status'], 'url 是搜索页而非资料本身，请改为 needs_link 并提供 searchQuery');
      }
      if (isDeepPlatformLink(resource.url) && resource.verification?.method !== 'manual_review') {
        addIssue(
          ctx,
          ['verification'],
          '指向具体视频、频道或播放列表的链接必须经人工打开核对，并记录 verification: { method: "manual_review", checkedAt }',
        );
      }
      return;
    }

    // needs_link：只允许提供搜索词，杜绝编造的直链、BV 号或 Video ID。
    if (!resource.searchQuery) {
      addIssue(ctx, ['searchQuery'], 'needs_link 资料必须提供精准的 searchQuery，便于后续批量核验回填');
    }
    if (resource.url !== undefined && !isPlatformSearchUrl(resource.url)) {
      addIssue(ctx, ['url'], 'needs_link 资料的 url 只能留空或指向平台标准搜索页，禁止填写未核验的直链');
    }
    if (resource.verification !== undefined) {
      addIssue(ctx, ['verification'], 'needs_link 资料尚未核验，不应包含 verification 记录');
    }
  });
