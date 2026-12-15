import type { IGlossaryTerm } from '@/types';

/**
 * 术语表：本学科的“生词本”。每个术语都要先用生活中的例子讲明白（analogy），再给专业定义（definition）。
 *
 * 三种用法：
 * - 知识点的 keyTerms 引用术语 ID，出现在学前导读“开始前先弄懂这几个词”中，学习者逐个展开；
 * - 正文里写 :term[显示文字]{id=术语ID}，学习者点一下就地展开解释；
 * - 搜索生词时直接跳到讲解它的知识页。
 *
 * analogy 里不要出现新的专业词，否则学习者为了看懂一个生词又遇到三个生词。
 */
export const glossary: IGlossaryTerm[] = [
  {
    id: 'tpl-term-structured-data',
    subjectId: 'template',
    term: '【模板】结构化数据',
    aliases: ['structured data'],
    analogy:
      '像体检表：姓名、身高、血压各填在固定的格子里，医生不用通读全文，直接看格子就能找到想要的那一项。',
    definition:
      '按固定字段组织的数据。CodeAtlas 中知识点的标题、代码、避坑与自检项都以字段形式写在 TypeScript 内容文件里，页面按字段统一渲染。',
    example: "keyTakeaway: '一句话写清本课最重要的结论'",
    lessonId: 'tpl-page-anatomy',
  },
  {
    id: 'tpl-term-validate',
    subjectId: 'template',
    term: '【模板】内容校验',
    aliases: ['validate'],
    analogy: '像交卷前的自动批改：漏填的空、写错格式的答案都会被圈出来，并告诉你错在第几题。',
    definition:
      'npm run validate 会检查所有内容包：字段类型、ID 引用、正文链接、资料防幻觉规则与教学设计是否齐全，发现问题时给出文件与位置。',
    example: 'npm run validate',
    lessonId: 'tpl-page-anatomy',
  },
];
