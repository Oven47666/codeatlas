import { z } from 'zod';
import { LANGUAGE_FILTERS } from '../common';
import { CONTENT_LIMITS } from '../rules';
import { DEFAULT_URL_STATE, ROADMAP_VIEWS } from '../url-state';
import { entityIdSchema, trackIdSchema } from './primitives';

/**
 * URL Query → IUrlState。任何非法或缺失的参数都降级为默认值（.catch），
 * 保证被篡改或过期的分享链接也能正常打开页面。
 */
export const urlStateSchema = z.object({
  subject: entityIdSchema.nullable().catch(DEFAULT_URL_STATE.subject),
  track: trackIdSchema.catch(DEFAULT_URL_STATE.track),
  lang: z.enum(LANGUAGE_FILTERS).catch(DEFAULT_URL_STATE.lang),
  q: z
    .string()
    .catch(DEFAULT_URL_STATE.q)
    .transform((value) => value.slice(0, CONTENT_LIMITS.urlQueryMaxLength)),
  view: z.enum(ROADMAP_VIEWS).catch(DEFAULT_URL_STATE.view),
});
