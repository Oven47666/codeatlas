import { describe, expect, it } from 'vitest';
import { findUnexplainedLines, missingPedagogy } from '../../../scripts/validate/content-validation';
import { buildLessonOutline, LESSON_SECTIONS } from '../../features/lesson/lesson-outline';
import { makeDemoPackage } from '../../test-fixtures/demo-package';
import type { IContentCatalog, IGlossaryTerm, ILesson, ISubjectPackage } from '../../types';
import { codeVariantSchema } from '../../types/schemas/code.schema';
import { lessonSchema } from '../../types/schemas/lesson.schema';
import { glossaryTermSchema } from '../../types/schemas/pedagogy.schema';
import { assembleCatalog } from '../catalog';
import { checkCatalogIntegrity } from '../catalog-integrity';

const TERM: IGlossaryTerm = {
  id: 'demo-term-loop',
  subjectId: 'demo',
  term: '循环',
  analogy: '像洗一摞碗：拿起一个、洗干净、放下，再拿下一个，直到洗完。',
  definition: '对一组元素中的每一个重复执行同一段代码的语句。',
  lessonId: 'demo-loops',
};

function withPedagogy(mutate: (pkg: ISubjectPackage) => void): IContentCatalog {
  const pkg = makeDemoPackage();
  pkg.glossary = [{ ...TERM }];
  mutate(pkg);
  return assembleCatalog([pkg]);
}

function errorsOf(catalog: IContentCatalog): string[] {
  return checkCatalogIntegrity(catalog)
    .filter((issue) => issue.severity === 'error')
    .map((issue) => issue.message);
}

function findLesson(pkg: ISubjectPackage, id: string): ILesson {
  const lesson = pkg.lessons.find((item) => item.id === id);
  if (!lesson) throw new Error(`fixture 缺少知识点 ${id}`);
  return lesson;
}

const VARIANT = {
  id: 'main',
  label: 'demo.py',
  kind: 'neutral' as const,
  language: 'python' as const,
  code: ['# 打印 1 到 3', 'for n in range(1, 4):', '    print(n)', '', 'total = 6'].join('\n'),
};

describe('代码逐行解析', () => {
  it('行号越界、顺序颠倒或范围重叠时契约校验失败', () => {
    const outOfRange = codeVariantSchema.safeParse({
      ...VARIANT,
      lineNotes: [{ line: 2, endLine: 9, why: '遍历', ifRemoved: '不再循环' }],
    });
    expect(outOfRange.success).toBe(false);

    const overlapping = codeVariantSchema.safeParse({
      ...VARIANT,
      lineNotes: [
        { line: 2, endLine: 3, why: '遍历并打印', ifRemoved: '什么也不打印' },
        { line: 3, why: '打印', ifRemoved: '没有输出' },
      ],
    });
    expect(overlapping.success).toBe(false);

    const valid = codeVariantSchema.safeParse({
      ...VARIANT,
      lineNotes: [
        { line: 2, why: '遍历 1 到 3', ifRemoved: '下一行缩进报错' },
        { line: 3, why: '打印当前数字', ifRemoved: '循环照跑但没有输出' },
      ],
    });
    expect(valid.success).toBe(true);
  });

  it('找出没有被解析覆盖的有效代码行，跳过空行与整行注释', () => {
    expect(
      findUnexplainedLines({
        code: VARIANT.code,
        lineNotes: [{ line: 2, endLine: 3, why: '遍历并打印', ifRemoved: '什么也不打印' }],
      }),
    ).toEqual([5]);
    expect(findUnexplainedLines({ code: VARIANT.code })).toEqual([]);
  });
});

describe('术语、学习深度与知识关联的契约', () => {
  it('术语的通俗类比不能与专业定义相同', () => {
    expect(glossaryTermSchema.safeParse(TERM).success).toBe(true);
    expect(glossaryTermSchema.safeParse({ ...TERM, analogy: TERM.definition }).success).toBe(false);
  });

  it('学习深度清单必须包含“必须掌握”，知识关联不能指向自身', () => {
    const base = findLesson(makeDemoPackage(), 'demo-loops');
    const noMaster = lessonSchema.safeParse({
      ...base,
      depthGuide: [
        { topic: 'range 的参数', depth: 'lookup' },
        { topic: '循环的写法', depth: 'understand' },
      ],
    });
    expect(noMaster.success).toBe(false);

    const selfLink = lessonSchema.safeParse({
      ...base,
      connections: { buildsOn: [{ lessonId: base.id, relation: '自己' }], usedIn: [] },
    });
    expect(selfLink.success).toBe(false);
  });
});

describe('教学设计的引用完整性', () => {
  it('合法的术语、关联与阶段实战没有错误', () => {
    const catalog = withPedagogy((pkg) => {
      const loops = findLesson(pkg, 'demo-loops');
      loops.keyTerms = ['demo-term-loop'];
      loops.connections = {
        buildsOn: [{ lessonId: 'demo-basics', relation: '循环体里用到的变量来自上一课' }],
        usedIn: [{ scenario: '批量处理文件', caseId: 'demo-case-loops' }],
      };
      const firstModule = pkg.modules[0];
      if (firstModule) firstModule.capstoneCaseId = 'demo-case-loops';
    });
    expect(errorsOf(catalog)).toEqual([]);
  });

  it('引用不存在的术语、知识点或案例时报错', () => {
    const catalog = withPedagogy((pkg) => {
      const loops = findLesson(pkg, 'demo-loops');
      loops.keyTerms = ['demo-term-missing'];
      loops.connections = {
        buildsOn: [{ lessonId: 'demo-missing', relation: '不存在' }],
        usedIn: [{ scenario: '不存在的案例', caseId: 'demo-case-missing' }],
      };
      const term = pkg.glossary?.[0];
      if (term) term.lessonId = 'demo-nowhere';
    });
    const errors = errorsOf(catalog);
    expect(errors).toContainEqual(expect.stringContaining('demo-term-missing'));
    expect(errors).toContainEqual(expect.stringContaining('demo-missing'));
    expect(errors).toContainEqual(expect.stringContaining('demo-case-missing'));
    expect(errors).toContainEqual(expect.stringContaining('demo-nowhere'));
  });

  it('同一个案例不能做两个阶段的实战，mvp 阶段不能用全知识案例', () => {
    const reused = withPedagogy((pkg) => {
      for (const module of pkg.modules) module.capstoneCaseId = 'demo-case-loops';
    });
    expect(errorsOf(reused)).toContainEqual(expect.stringContaining('只能对应一个阶段'));

    const fullCase = withPedagogy((pkg) => {
      const demoCase = pkg.cases[0];
      if (demoCase) demoCase.track = 'full';
      for (const lesson of pkg.lessons) lesson.caseIds = [];
      const firstModule = pkg.modules[0];
      if (firstModule) firstModule.capstoneCaseId = 'demo-case-loops';
    });
    expect(errorsOf(fullCase)).toContainEqual(expect.stringContaining('必须是 mvp 案例'));
  });
});

describe('知识页结构', () => {
  it('有学前导读与知识关联时，页内目录包含这两个区块且顺序正确', () => {
    const pkg = makeDemoPackage();
    const loops = findLesson(pkg, 'demo-loops');
    expect(buildLessonOutline(loops, []).map((item) => item.id)).not.toContain(LESSON_SECTIONS.primer.id);

    loops.plainIntro = { analogy: '像洗一摞碗', definition: '对每个元素重复执行同一段代码' };
    loops.connections = { buildsOn: [{ lessonId: 'demo-basics', relation: '用到变量' }], usedIn: [] };
    const ids = buildLessonOutline(loops, []).map((item) => item.id);
    expect(ids[0]).toBe(LESSON_SECTIONS.primer.id);
    expect(ids.indexOf(LESSON_SECTIONS.connections.id)).toBe(ids.indexOf(LESSON_SECTIONS.checklist.id) - 1);
  });

  it('列出已发布知识点还缺的教学支架', () => {
    const loops = findLesson(makeDemoPackage(), 'demo-loops');
    expect(missingPedagogy(loops)).toHaveLength(5);
  });
});
