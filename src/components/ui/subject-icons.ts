import {
  BookOpen,
  Braces,
  Brain,
  ChartLine,
  Cloud,
  Code,
  Cpu,
  Database,
  FileCode,
  GitBranch,
  Globe,
  Layers,
  type LucideIcon,
  Network,
  Server,
  Shield,
  Smartphone,
  SquareTerminal,
  Table2,
  Terminal,
  Workflow,
} from 'lucide-react';

/**
 * 学科图标注册表。ISubject.icon 写这里的图标名（PascalCase），未注册的名称回退为 BookOpen。
 *
 * 只注册精选的一组图标，避免把整个 lucide 图标库打进包里。新学科需要其他图标时在这里追加一行；
 * `npm run new:subject` 与 `npm run validate` 都读取这份注册表，图标名写错会直接提示。
 */
export const SUBJECT_ICONS: Readonly<Record<string, LucideIcon>> = {
  BookOpen,
  Braces,
  Brain,
  ChartLine,
  Cloud,
  Code,
  Cpu,
  Database,
  FileCode,
  GitBranch,
  Globe,
  Layers,
  Network,
  Server,
  Shield,
  Smartphone,
  SquareTerminal,
  Table2,
  Terminal,
  Workflow,
};

export const DEFAULT_SUBJECT_ICON = 'BookOpen';

/** 已注册的图标名，按字母排序。 */
export const SUBJECT_ICON_NAMES: readonly string[] = Object.keys(SUBJECT_ICONS).sort();

export function resolveSubjectIcon(name: string): LucideIcon {
  return SUBJECT_ICONS[name] ?? BookOpen;
}
