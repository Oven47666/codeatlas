import type { IContentCatalog, ILesson, LessonId, TrackId } from '../types';
import { resolveLessonTracks } from './tracks';

export type IntegritySeverity = 'error' | 'warning';

export interface IIntegrityIssue {
  severity: IntegritySeverity;
  path: (string | number)[];
  message: string;
}

type Path = (string | number)[];

/** 找出前置依赖图中的所有环，每个环以首尾相同的 ID 序列表示。 */
export function findPrerequisiteCycles(lessons: readonly Pick<ILesson, 'id' | 'prerequisites'>[]): LessonId[][] {
  const graph = new Map(lessons.map((lesson) => [lesson.id, lesson.prerequisites]));
  const state = new Map<LessonId, 'visiting' | 'done'>();
  const stack: LessonId[] = [];
  const cycles: LessonId[][] = [];

  const visit = (id: LessonId): void => {
    const current = state.get(id);
    if (current === 'done') return;
    if (current === 'visiting') {
      cycles.push([...stack.slice(stack.indexOf(id)), id]);
      return;
    }
    state.set(id, 'visiting');
    stack.push(id);
    for (const next of graph.get(id) ?? []) {
      if (graph.has(next)) visit(next);
    }
    stack.pop();
    state.set(id, 'done');
  };

  for (const id of graph.keys()) visit(id);
  return cycles;
}

/**
 * 跨实体完整性检查（Zod 字段级校验之后执行）。
 *
 * error：全局唯一性、死链、依赖成环、轨道规则冲突 —— 任何一条都会让校验失败；
 * warning：不影响运行但建议修复的问题（缺少资料、案例单向关联等）。
 */
export function checkCatalogIntegrity(catalog: IContentCatalog): IIntegrityIssue[] {
  const issues: IIntegrityIssue[] = [];
  const error = (path: Path, message: string): void => {
    issues.push({ severity: 'error', path, message });
  };
  const warn = (path: Path, message: string): void => {
    issues.push({ severity: 'warning', path, message });
  };

  const reportDuplicateKeys = (entries: { key: string; path: Path }[], label: string): void => {
    const firstSeen = new Map<string, Path>();
    for (const entry of entries) {
      const first = firstSeen.get(entry.key);
      if (first) error(entry.path, `${label} "${entry.key}" 重复（首次出现于 ${first.join('.')}）`);
      else firstSeen.set(entry.key, entry.path);
    }
  };

  // 1. 全局唯一性
  reportDuplicateKeys(
    catalog.subjects.map((s, i) => ({ key: s.id, path: ['subjects', i, 'id'] })),
    '学科 ID',
  );
  reportDuplicateKeys(
    catalog.modules.map((m, i) => ({ key: m.id, path: ['modules', i, 'id'] })),
    '模块 ID',
  );
  reportDuplicateKeys(
    catalog.lessons.map((l, i) => ({ key: l.id, path: ['lessons', i, 'id'] })),
    '知识点 ID',
  );
  reportDuplicateKeys(
    catalog.lessons.map((l, i) => ({ key: l.slug, path: ['lessons', i, 'slug'] })),
    '知识点 slug',
  );
  reportDuplicateKeys(
    catalog.cases.map((c, i) => ({ key: c.id, path: ['cases', i, 'id'] })),
    '案例 ID',
  );
  reportDuplicateKeys(
    catalog.resources.map((r, i) => ({ key: r.id, path: ['resources', i, 'id'] })),
    '资料 ID',
  );
  reportDuplicateKeys(
    catalog.cheatsheets.map((s, i) => ({ key: s.id, path: ['cheatsheets', i, 'id'] })),
    '速查分组 ID',
  );
  reportDuplicateKeys(
    catalog.glossary.map((t, i) => ({ key: t.id, path: ['glossary', i, 'id'] })),
    '术语 ID',
  );
  reportDuplicateKeys(
    [
      ...catalog.lessons.flatMap((l, i) =>
        l.codeSnippets.map((s, j) => ({ key: s.id, path: ['lessons', i, 'codeSnippets', j, 'id'] as Path })),
      ),
      ...catalog.cheatsheets.flatMap((sec, i) =>
        sec.entries.map((e, j) => ({ key: e.id, path: ['cheatsheets', i, 'entries', j, 'id'] as Path })),
      ),
    ],
    '代码片段 ID',
  );

  const subjectById = new Map(catalog.subjects.map((s) => [s.id, s]));
  const moduleById = new Map(catalog.modules.map((m) => [m.id, m]));
  const lessonById = new Map(catalog.lessons.map((l) => [l.id, l]));
  const caseById = new Map(catalog.cases.map((c) => [c.id, c]));
  const resourceById = new Map(catalog.resources.map((r) => [r.id, r]));
  const termById = new Map(catalog.glossary.map((t) => [t.id, t]));

  // 2. 学科
  catalog.subjects.forEach((subject, i) => {
    subject.recommendedPrereqSubjects.forEach((prereq, j) => {
      if (!subjectById.has(prereq)) {
        error(['subjects', i, 'recommendedPrereqSubjects', j], `学科 "${subject.id}" 的推荐先修学科 "${prereq}" 未注册`);
      }
    });
    const modules = catalog.modules.filter((m) => m.subjectId === subject.id);
    const lessons = catalog.lessons.filter((l) => l.subjectId === subject.id);
    if (modules.length === 0) error(['subjects', i], `学科 "${subject.id}" 尚无任何模块`);
    if (lessons.length === 0) error(['subjects', i], `学科 "${subject.id}" 尚无任何知识点`);
  });

  // 3. 模块
  const moduleOrderKeys: { key: string; path: Path }[] = [];
  catalog.modules.forEach((module, i) => {
    const subject = subjectById.get(module.subjectId);
    if (!subject) {
      error(['modules', i, 'subjectId'], `模块 "${module.id}" 所属学科 "${module.subjectId}" 不存在`);
      return;
    }
    if (!subject.supportedTracks.includes(module.track)) {
      error(['modules', i, 'track'], `模块 "${module.id}" 的轨道 "${module.track}" 不在学科 "${subject.id}" 支持的轨道中`);
    }
    const lessons = catalog.lessons.filter((l) => l.moduleId === module.id);
    if (lessons.length === 0) {
      error(['modules', i], `模块 "${module.id}" 尚无任何知识点`);
    } else if (module.track === 'mvp' && !lessons.some((l) => l.priority === 'core')) {
      error(['modules', i, 'track'], `mvp 模块 "${module.id}" 至少需要一个 priority 为 core 的知识点`);
    }
    moduleOrderKeys.push({ key: `${module.subjectId} / order ${module.order}`, path: ['modules', i, 'order'] });
  });
  reportDuplicateKeys(moduleOrderKeys, '模块排序');

  // 4. 知识点
  const lessonTracks = new Map<LessonId, TrackId[]>();
  const lessonOrderKeys: { key: string; path: Path }[] = [];
  catalog.lessons.forEach((lesson, i) => {
    const subject = subjectById.get(lesson.subjectId);
    const module = moduleById.get(lesson.moduleId);
    if (!subject) error(['lessons', i, 'subjectId'], `知识点 "${lesson.id}" 所属学科 "${lesson.subjectId}" 不存在`);
    if (!module) {
      error(['lessons', i, 'moduleId'], `知识点 "${lesson.id}" 所属模块 "${lesson.moduleId}" 不存在`);
    } else if (module.subjectId !== lesson.subjectId) {
      error(['lessons', i, 'moduleId'], `知识点 "${lesson.id}" 与模块 "${module.id}" 不属于同一学科`);
    }

    if (subject && module) {
      const tracks = resolveLessonTracks(lesson, module, subject.supportedTracks);
      lessonTracks.set(lesson.id, tracks);
      if (tracks.length === 0) {
        error(['lessons', i], `知识点 "${lesson.id}" 不属于任何轨道，请检查 priority 与模块 track`);
      }
      if (lesson.priority === 'core' && module.track !== 'mvp' && subject.supportedTracks.includes('mvp')) {
        error(
          ['lessons', i, 'priority'],
          `core（最小必学）知识点 "${lesson.id}" 必须放在 mvp 模块中，当前模块 "${module.id}" 的 track 为 ${module.track}`,
        );
      }
    }
    lessonOrderKeys.push({ key: `${lesson.moduleId} / order ${lesson.order}`, path: ['lessons', i, 'order'] });

    lesson.prerequisites.forEach((prereq, j) => {
      if (!lessonById.has(prereq)) {
        error(['lessons', i, 'prerequisites', j], `知识点 "${lesson.id}" 的前置知识点 "${prereq}" 不存在`);
      }
    });

    lesson.caseIds.forEach((caseId, j) => {
      const caseStudy = caseById.get(caseId);
      if (!caseStudy) {
        error(['lessons', i, 'caseIds', j], `知识点 "${lesson.id}" 引用的案例 "${caseId}" 不存在`);
      } else if (!caseStudy.relatedLessonIds.includes(lesson.id)) {
        error(['lessons', i, 'caseIds', j], `案例 "${caseId}" 的 relatedLessonIds 必须反向包含知识点 "${lesson.id}"`);
      }
    });

    lesson.videos.forEach((ref, j) => {
      const resource = resourceById.get(ref.resourceId);
      if (!resource) {
        error(['lessons', i, 'videos', j, 'resourceId'], `知识点 "${lesson.id}" 引用的视频资料 "${ref.resourceId}" 不存在`);
      } else if (resource.type !== 'video') {
        error(['lessons', i, 'videos', j, 'resourceId'], `videos 只能引用 type 为 video 的资料，"${resource.id}" 的 type 为 ${resource.type}`);
      } else if (!resource.subjectIds.includes(lesson.subjectId)) {
        warn(['lessons', i, 'videos', j, 'resourceId'], `资料 "${resource.id}" 的 subjectIds 未包含 "${lesson.subjectId}"，资源中心按学科筛选时将查不到它`);
      }
    });

    lesson.references.forEach((ref, j) => {
      const resource = resourceById.get(ref.resourceId);
      if (!resource) {
        error(['lessons', i, 'references', j, 'resourceId'], `知识点 "${lesson.id}" 引用的参考资料 "${ref.resourceId}" 不存在`);
      } else if (resource.type === 'video') {
        error(['lessons', i, 'references', j, 'resourceId'], `视频资料 "${resource.id}" 应放入 videos 而非 references`);
      } else if (!resource.subjectIds.includes(lesson.subjectId)) {
        warn(['lessons', i, 'references', j, 'resourceId'], `资料 "${resource.id}" 的 subjectIds 未包含 "${lesson.subjectId}"，资源中心按学科筛选时将查不到它`);
      }
    });

    lesson.keyTerms?.forEach((termId, j) => {
      if (!termById.has(termId)) {
        error(['lessons', i, 'keyTerms', j], `知识点 "${lesson.id}" 引用的术语 "${termId}" 不在术语表中`);
      }
    });
    lesson.connections?.buildsOn.forEach((link, j) => {
      if (!lessonById.has(link.lessonId)) {
        error(['lessons', i, 'connections', 'buildsOn', j, 'lessonId'], `知识关联引用的知识点 "${link.lessonId}" 不存在`);
      }
    });
    lesson.connections?.usedIn.forEach((link, j) => {
      if (link.lessonId !== undefined && !lessonById.has(link.lessonId)) {
        error(['lessons', i, 'connections', 'usedIn', j, 'lessonId'], `知识关联引用的知识点 "${link.lessonId}" 不存在`);
      }
      if (link.caseId !== undefined && !caseById.has(link.caseId)) {
        error(['lessons', i, 'connections', 'usedIn', j, 'caseId'], `知识关联引用的案例 "${link.caseId}" 不存在`);
      }
    });

    if (lesson.videos.length + lesson.references.length === 0) {
      warn(['lessons', i], `知识点 "${lesson.id}" 尚未关联任何视频或参考资料`);
    }
  });
  reportDuplicateKeys(lessonOrderKeys, '知识点排序');

  // 5. MVP 学习者不能被全知识轨道的前置知识点卡住
  catalog.lessons.forEach((lesson, i) => {
    if (!lessonTracks.get(lesson.id)?.includes('mvp')) return;
    lesson.prerequisites.forEach((prereq, j) => {
      const prereqTracks = lessonTracks.get(prereq);
      if (prereqTracks && !prereqTracks.includes('mvp')) {
        error(
          ['lessons', i, 'prerequisites', j],
          `MVP 轨道知识点 "${lesson.id}" 的前置 "${prereq}" 不在 MVP 轨道中，MVP 学习者将无法满足前置`,
        );
      }
    });
  });

  // 6. 前置依赖不得成环
  const lessonIndex = new Map(catalog.lessons.map((lesson, i) => [lesson.id, i]));
  for (const cycle of findPrerequisiteCycles(catalog.lessons)) {
    const start = cycle[0];
    const index = start === undefined ? undefined : lessonIndex.get(start);
    error(index === undefined ? ['lessons'] : ['lessons', index, 'prerequisites'], `前置依赖成环：${cycle.join(' → ')}`);
  }

  // 7. 案例
  catalog.cases.forEach((caseStudy, i) => {
    const subject = subjectById.get(caseStudy.subjectId);
    if (!subject) {
      error(['cases', i, 'subjectId'], `案例 "${caseStudy.id}" 所属学科 "${caseStudy.subjectId}" 不存在`);
    } else if (!subject.supportedTracks.includes(caseStudy.track)) {
      error(['cases', i, 'track'], `案例 "${caseStudy.id}" 的轨道 "${caseStudy.track}" 不在学科 "${subject.id}" 支持的轨道中`);
    }
    caseStudy.relatedLessonIds.forEach((lessonId, j) => {
      const lesson = lessonById.get(lessonId);
      if (!lesson) {
        error(['cases', i, 'relatedLessonIds', j], `案例 "${caseStudy.id}" 关联的知识点 "${lessonId}" 不存在`);
        return;
      }
      if (!lesson.caseIds.includes(caseStudy.id)) {
        warn(['cases', i, 'relatedLessonIds', j], `知识点 "${lessonId}" 未在 caseIds 中回链案例 "${caseStudy.id}"，该知识页不会展示此案例`);
      }
      if (caseStudy.track === 'mvp' && !(lessonTracks.get(lessonId) ?? []).includes('mvp')) {
        error(['cases', i, 'relatedLessonIds', j], `mvp 案例 "${caseStudy.id}" 关联的知识点 "${lessonId}" 不在 MVP 轨道中`);
      }
    });
  });

  // 8. 速查表
  const sectionOrderKeys: { key: string; path: Path }[] = [];
  catalog.cheatsheets.forEach((section, i) => {
    if (!subjectById.has(section.subjectId)) {
      error(['cheatsheets', i, 'subjectId'], `速查分组 "${section.id}" 所属学科 "${section.subjectId}" 不存在`);
    }
    sectionOrderKeys.push({ key: `${section.subjectId} / order ${section.order}`, path: ['cheatsheets', i, 'order'] });
    section.entries.forEach((entry, j) => {
      entry.relatedLessonIds.forEach((lessonId, k) => {
        if (!lessonById.has(lessonId)) {
          error(['cheatsheets', i, 'entries', j, 'relatedLessonIds', k], `速查条目 "${entry.id}" 关联的知识点 "${lessonId}" 不存在`);
        }
      });
    });
  });
  reportDuplicateKeys(sectionOrderKeys, '速查分组排序');

  // 9. 术语表
  catalog.glossary.forEach((term, i) => {
    if (!subjectById.has(term.subjectId)) {
      error(['glossary', i, 'subjectId'], `术语 "${term.id}" 所属学科 "${term.subjectId}" 不存在`);
    }
    if (term.lessonId !== undefined && !lessonById.has(term.lessonId)) {
      error(['glossary', i, 'lessonId'], `术语 "${term.id}" 指向的讲解知识点 "${term.lessonId}" 不存在`);
    }
  });

  // 10. 阶段综合实战
  const capstoneOwner = new Map<string, string>();
  catalog.modules.forEach((module, i) => {
    const caseId = module.capstoneCaseId;
    if (caseId === undefined) return;
    const path: Path = ['modules', i, 'capstoneCaseId'];
    const caseStudy = caseById.get(caseId);
    if (!caseStudy) {
      error(path, `模块 "${module.id}" 的阶段实战案例 "${caseId}" 不存在`);
      return;
    }
    const owner = capstoneOwner.get(caseId);
    if (owner) error(path, `案例 "${caseId}" 已经是模块 "${owner}" 的阶段实战，一个案例只能对应一个阶段`);
    else capstoneOwner.set(caseId, module.id);
    if (caseStudy.subjectId !== module.subjectId) {
      error(path, `阶段实战案例 "${caseId}" 与模块 "${module.id}" 不属于同一学科`);
    }
    if (module.track === 'mvp' && caseStudy.track !== 'mvp') {
      error(path, `mvp 模块 "${module.id}" 的阶段实战必须是 mvp 案例，"${caseId}" 属于全知识轨道`);
    }
    for (const lessonId of caseStudy.relatedLessonIds) {
      const lessonModule = moduleById.get(lessonById.get(lessonId)?.moduleId ?? '');
      if (lessonModule && lessonModule.subjectId === module.subjectId && lessonModule.order > module.order) {
        warn(path, `阶段实战 "${caseId}" 用到了后面阶段「${lessonModule.title}」的知识点 "${lessonId}"，学完本阶段的学习者还做不了它`);
      }
    }
  });

  // 11. 资料
  catalog.resources.forEach((resource, i) => {
    resource.subjectIds.forEach((subjectId, j) => {
      if (!subjectById.has(subjectId)) {
        error(['resources', i, 'subjectIds', j], `资料 "${resource.id}" 关联的学科 "${subjectId}" 未注册`);
      }
    });
  });

  return issues;
}
