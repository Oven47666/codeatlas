import { z } from 'zod';
import { CODE_VARIANT_KINDS, PRESET_OUTPUT_STATUSES, SNIPPET_LAYOUTS, SQL_DATABASES, SQL_RUN_MODES, SQL_SANDBOX_DATASETS } from '../code';
import type { ICodeSnippet } from '../code';
import {
  addIssue,
  codeLanguageSchema,
  codeSchema,
  entityIdSchema,
  optionalTextSchema,
  reportDuplicates,
  tagsSchema,
  textSchema,
  type IssueSink,
} from './primitives';
import { lineNoteSchema, refineLineNotes } from './pedagogy.schema';

const resultCellSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);

export const resultTableSchema = z
  .strictObject({
    columns: z.array(z.string().min(1, '列名不能为空')).min(1, '至少需要一列'),
    rows: z.array(z.array(resultCellSchema)),
  })
  .superRefine((table, ctx) => {
    table.rows.forEach((row, index) => {
      if (row.length !== table.columns.length) {
        addIssue(ctx, ['rows', index], `第 ${index + 1} 行有 ${row.length} 个单元格，应与列数 ${table.columns.length} 一致`);
      }
    });
  });

export const presetOutputSchema = z
  .strictObject({
    status: z.enum(PRESET_OUTPUT_STATUSES),
    stdout: z.string().optional(),
    stderr: z.string().optional(),
    table: resultTableSchema.optional(),
  })
  .superRefine((output, ctx) => {
    const hasStdout = (output.stdout ?? '').trim().length > 0;
    const hasStderr = (output.stderr ?? '').trim().length > 0;
    if (!hasStdout && !hasStderr && output.table === undefined) {
      addIssue(ctx, [], '预设输出至少需要提供 stdout、stderr 或 table 之一');
    }
    if (output.status === 'error' && !hasStderr) {
      addIssue(ctx, ['stderr'], 'status 为 error 时必须提供 stderr（真实的报错信息）');
    }
  });

const filenameSchema = z.string().regex(/^[\w.-]+$/, '文件名只能包含字母、数字、下划线、点与连字符');

/** SQL 代码在浏览器沙盒中的运行方式：运行方式与必填字段一一对应。 */
export const sqlRunSchema = z
  .strictObject({
    dataset: z.enum(SQL_SANDBOX_DATASETS),
    mode: z.enum(SQL_RUN_MODES),
    expectedError: z.string().trim().min(3, '预期报错片段至少 3 个字符').optional(),
    databases: z.array(z.enum(SQL_DATABASES)).min(1, '至少标注一种适用的数据库').optional(),
    setup: z.string().trim().min(1).optional(),
  })
  .superRefine((spec, ctx) => {
    if (spec.mode === 'expected-error' && !spec.expectedError) {
      addIssue(ctx, ['expectedError'], 'expected-error 模式必须写明预期报错片段，用来确认示例是“因为对的原因而失败”');
    }
    if (spec.mode !== 'expected-error' && spec.expectedError) {
      addIssue(ctx, ['expectedError'], `只有 expected-error 模式才能填写预期报错，当前为 ${spec.mode}`);
    }
    if (spec.mode === 'other-database' && !spec.databases) {
      addIssue(ctx, ['databases'], 'other-database 模式必须标注适用的数据库');
    }
    if (spec.mode !== 'other-database' && spec.databases) {
      addIssue(ctx, ['databases'], `只有 other-database 模式才能标注其他数据库，当前为 ${spec.mode}`);
    }
    if (spec.mode === 'other-database' && spec.setup) {
      addIssue(ctx, ['setup'], 'other-database 模式不会在沙盒中执行，不需要前置脚本');
    }
  });

const codeFileShape = {
  language: codeLanguageSchema,
  code: codeSchema,
  filename: filenameSchema.optional(),
  sqlRun: sqlRunSchema.optional(),
};

function refineSqlRunLanguage(file: { language: string; sqlRun?: unknown }, ctx: IssueSink): void {
  if (file.sqlRun !== undefined && file.language !== 'sql') {
    addIssue(ctx, ['sqlRun'], `只有 SQL 代码才能声明 sqlRun，当前语言为 ${file.language}`);
  }
}

export const codeFileSchema = z.strictObject(codeFileShape).superRefine(refineSqlRunLanguage);

export const codeVariantSchema = z
  .strictObject({
    ...codeFileShape,
    id: entityIdSchema,
    label: textSchema,
    kind: z.enum(CODE_VARIANT_KINDS),
    highlightLines: z.array(z.number().int().positive('行号从 1 开始')).min(1).optional(),
    explanation: optionalTextSchema,
    preset: presetOutputSchema.optional(),
    lineNotes: z.array(lineNoteSchema).min(1, '逐行解析至少需要一条').optional(),
  })
  .superRefine((variant, ctx) => {
    refineSqlRunLanguage(variant, ctx);
    const lineCount = variant.code.split(/\r?\n/).length;
    if (variant.lineNotes) refineLineNotes(variant.lineNotes, lineCount, ctx, ['lineNotes']);
    if (!variant.highlightLines) return;
    variant.highlightLines.forEach((line, index) => {
      if (line > lineCount) {
        addIssue(ctx, ['highlightLines', index], `高亮行 ${line} 超出代码总行数 ${lineCount}`);
      }
    });
    reportDuplicates(ctx, ['highlightLines'], variant.highlightLines.map(String), '高亮行号');
  });

/** 代码片段字段定义：知识点代码区与速查表条目共用（速查表条目在此基础上扩展字段）。 */
export const codeSnippetShape = {
  id: entityIdSchema,
  title: textSchema,
  description: optionalTextSchema,
  layout: z.enum(SNIPPET_LAYOUTS),
  variants: z.array(codeVariantSchema).min(1, '至少需要一个代码变体'),
  tags: tagsSchema,
};

/** 片段级规则：布局与变体数量匹配、变体 ID 唯一、错误写法必须配推荐写法。 */
export function refineCodeSnippet(snippet: ICodeSnippet, ctx: IssueSink): void {
  const count = snippet.variants.length;
  if (snippet.layout === 'single' && count !== 1) {
    addIssue(ctx, ['variants'], `single 布局只能有 1 个变体，当前为 ${count} 个`);
  }
  if (snippet.layout === 'tabs' && count < 2) {
    addIssue(ctx, ['variants'], 'tabs 布局至少需要 2 个变体');
  }
  if (snippet.layout === 'split' && count !== 2) {
    addIssue(ctx, ['variants'], `split 分栏布局必须恰好 2 个变体，当前为 ${count} 个`);
  }
  reportDuplicates(
    ctx,
    ['variants'],
    snippet.variants.map((variant) => variant.id),
    '变体 ID ',
  );
  const kinds = new Set(snippet.variants.map((variant) => variant.kind));
  if (kinds.has('bad') && !kinds.has('good')) {
    addIssue(ctx, ['variants'], '出现“错误写法”(bad) 时必须同时给出“推荐写法”(good)');
  }
}

export const codeSnippetSchema = z.strictObject(codeSnippetShape).superRefine(refineCodeSnippet);
