import type { ISubjectPackage } from './catalog';

/**
 * 内容作者入口：`content/<subjectId>/index.ts` 中 `export default defineSubjectPackage({...})`。
 * 仅用于获得完整的类型推断与编辑器提示；运行时校验由 Zod Schema 与 `npm run validate` 负责。
 */
export function defineSubjectPackage(pkg: ISubjectPackage): ISubjectPackage {
  return pkg;
}

/**
 * 去掉多行文本的公共缩进与首尾空行，让内容文件里的代码可以跟随 TS 缩进书写。
 * 制表符按原样参与缩进比较，混用空格与制表符时以字符数计算。
 */
export function dedentCode(text: string): string {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  while (lines.length > 0 && lines[0]?.trim() === '') lines.shift();
  while (lines.length > 0 && lines[lines.length - 1]?.trim() === '') lines.pop();

  let indent = Number.POSITIVE_INFINITY;
  for (const line of lines) {
    if (line.trim() === '') continue;
    const leading = line.length - line.trimStart().length;
    indent = Math.min(indent, leading);
  }
  if (!Number.isFinite(indent) || indent === 0) return lines.join('\n');
  return lines.map((line) => line.slice(Math.min(indent, line.length - line.trimStart().length))).join('\n');
}

/**
 * 代码字面量模板标签：`code\`...\``。
 * 使用原始字符串（反斜杠保持原样，`"\n"` 不会被转成换行），并自动去除公共缩进。
 */
export function code(strings: TemplateStringsArray, ...values: readonly unknown[]): string {
  return dedentCode(String.raw({ raw: strings.raw }, ...values));
}
