import type { LucideProps } from 'lucide-react';
import { resolveSubjectIcon } from './subject-icons';

/** 学科图标：按 ISubject.icon 从注册表（./subject-icons.ts）解析，未注册的名称显示默认图标。 */
export function SubjectIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = resolveSubjectIcon(name);
  return <Icon aria-hidden {...props} />;
}
