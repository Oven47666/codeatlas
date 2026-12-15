import type { CodeLanguage, SnippetId } from './common';
import type { ILineNote } from './pedagogy';

/** 代码变体类型：neutral = 普通示例；bad / good = 错误写法与推荐写法；dialect = 多数据库方言等平行写法。 */
export const CODE_VARIANT_KINDS = ['neutral', 'bad', 'good', 'dialect'] as const;
export type CodeVariantKind = (typeof CODE_VARIANT_KINDS)[number];

/** 代码区布局：single = 单块；tabs = 多标签页；split = 左右分栏（正反对比）。 */
export const SNIPPET_LAYOUTS = ['single', 'tabs', 'split'] as const;
export type SnippetLayout = (typeof SNIPPET_LAYOUTS)[number];

/** 预设输出的结果状态（用于演示“错误写法会报什么错”）。 */
export const PRESET_OUTPUT_STATUSES = ['success', 'error'] as const;
export type PresetOutputStatus = (typeof PRESET_OUTPUT_STATUSES)[number];

export type ResultCell = string | number | boolean | null;

/** 表格型输出（SQL 查询结果、DataFrame 预览）。每行长度必须等于列数。 */
export interface IResultTable {
  columns: string[];
  rows: ResultCell[][];
}

/**
 * 预设运行输出：MockCodeRunner 回放的数据。
 * 至少提供 stdout / stderr / table 之一；status 为 error 时必须提供 stderr。
 */
export interface IPresetOutput {
  status: PresetOutputStatus;
  stdout?: string;
  stderr?: string;
  table?: IResultTable;
}

/**
 * SQL 沙盒的示例库：
 * - `orders`：单表订单示例（7 单），单表查询、函数与聚合模块使用；
 * - `shop`：电商四表示例（5 位客户、4 件商品、10 单、13 条明细），多表连接及之后的模块使用；
 * - `empty`：空库，代码自己建表。
 */
export const SQL_SANDBOX_DATASETS = ['orders', 'shop', 'empty'] as const;
export type SqlSandboxDataset = (typeof SQL_SANDBOX_DATASETS)[number];

/**
 * SQL 示例在浏览器 SQLite 沙盒中的运行方式：
 * - `runnable`：应当成功执行；
 * - `expected-error`：故意写错的示例，必须因为 `expectedError` 所述的原因失败；
 * - `other-database`：只适用于 `databases` 所列数据库，沙盒不执行，只能回放作者写好的输出。
 */
export const SQL_RUN_MODES = ['runnable', 'expected-error', 'other-database'] as const;
export type SqlRunMode = (typeof SQL_RUN_MODES)[number];

/** 示例代码适用的数据库（other-database 模式下标注，不含沙盒本身的 sqlite）。 */
export const SQL_DATABASES = ['postgresql', 'mysql', 'sqlserver', 'duckdb', 'clickhouse'] as const;
export type SqlDatabase = (typeof SQL_DATABASES)[number];

/** 由内容声明的 SQL 运行环境：编辑代码不会改变它。 */
export interface ISqlRunSpec {
  dataset: SqlSandboxDataset;
  mode: SqlRunMode;
  /** mode 为 expected-error 时必填：SQLite 报错信息中必须出现的片段，用来确认“因为对的原因而失败”。 */
  expectedError?: string;
  /** mode 为 other-database 时必填：这段代码适用的数据库。 */
  databases?: SqlDatabase[];
  /** 在示例库之上、执行代码之前运行的前置脚本（建表与演示数据），页面上可以展开查看。 */
  setup?: string;
}

/** 一段完整代码文件（案例 starter / solution / setup 使用）。 */
export interface ICodeFile {
  language: CodeLanguage;
  code: string;
  /** 展示在代码块标题栏的文件名，例如 `clean_orders.py`。 */
  filename?: string;
  /** SQL 代码在浏览器沙盒中的运行方式（只对 language 为 sql 的代码有效）。 */
  sqlRun?: ISqlRunSpec;
}

/** 代码片段中的一个变体（一个标签页或分栏的一侧）。 */
export interface ICodeVariant extends ICodeFile {
  /** 片段内唯一，用于标签页 key 与 Mock 输出键 `${snippetId}#${variantId}`。 */
  id: string;
  /** 标签页标题，例如“错误写法”“推荐写法”“PostgreSQL”。 */
  label: string;
  kind: CodeVariantKind;
  /** 需要高亮的行号（从 1 开始）。 */
  highlightLines?: number[];
  /** 变体下方的要点解析。 */
  explanation?: string;
  /** 存在时代码区显示“模拟运行”按钮。 */
  preset?: IPresetOutput;
  /** 代码逐行解析：每行为什么存在、删掉会怎样（按行号升序，范围不重叠）。 */
  lineNotes?: ILineNote[];
}

/** 可复制代码片段：知识点代码区与速查表共用的结构。 */
export interface ICodeSnippet {
  /** 全站唯一。 */
  id: SnippetId;
  title: string;
  description?: string;
  layout: SnippetLayout;
  variants: ICodeVariant[];
  tags: string[];
}
