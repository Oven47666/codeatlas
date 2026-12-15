import { z } from 'zod';
import { TRACK_IDS } from '../common';
import { ICON_NAME_PATTERN, SEMVER_PATTERN } from '../rules';
import {
  addIssue,
  codeLanguageSchema,
  entityIdSchema,
  orderSchema,
  reportDuplicates,
  textSchema,
  trackIdSchema,
} from './primitives';

export const subjectSchema = z
  .strictObject({
    id: entityIdSchema,
    name: textSchema,
    icon: z.string().regex(ICON_NAME_PATTERN, '必须是 lucide-react 图标名（PascalCase），例如 FileCode2'),
    description: textSchema,
    supportedTracks: z.array(trackIdSchema).min(1, '至少支持一条学习轨道'),
    version: z.string().regex(SEMVER_PATTERN, '必须是语义化版本号，例如 1.0.0'),
    recommendedPrereqSubjects: z.array(entityIdSchema),
    order: orderSchema,
    primaryLanguage: codeLanguageSchema,
    trackGoals: z.partialRecord(trackIdSchema, textSchema),
  })
  .superRefine((subject, ctx) => {
    reportDuplicates(ctx, ['supportedTracks'], subject.supportedTracks, '支持的轨道');
    reportDuplicates(ctx, ['recommendedPrereqSubjects'], subject.recommendedPrereqSubjects, '推荐先修学科');
    if (subject.recommendedPrereqSubjects.includes(subject.id)) {
      addIssue(ctx, ['recommendedPrereqSubjects'], '推荐先修学科不能包含学科自身');
    }
    for (const track of TRACK_IDS) {
      const supported = subject.supportedTracks.includes(track);
      const hasGoal = subject.trackGoals[track] !== undefined;
      if (supported && !hasGoal) {
        addIssue(ctx, ['trackGoals', track], `支持的轨道 "${track}" 缺少学习目标说明`);
      }
      if (!supported && hasGoal) {
        addIssue(ctx, ['trackGoals', track], `轨道 "${track}" 未在 supportedTracks 中声明，不应填写学习目标`);
      }
    }
  });
