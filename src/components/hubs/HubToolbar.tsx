import type { ReactNode } from 'react';
import { useCatalog } from '@/app/catalog-context';
import { useUrlState } from '@/app/url-state';
import { FilterSelect, KeywordInput } from '@/components/ui/Page';

/** 聚合页筛选栏：学科（?subject=）与关键词（?q=）写入 URL，其余筛选由页面追加。 */
export function HubToolbar({ placeholder, children, resultText }: { placeholder: string; children?: ReactNode; resultText: string }) {
  const index = useCatalog();
  const { state, setUrlState } = useUrlState();
  return (
    <div className="mb-8 flex flex-col gap-3 rounded-lg border border-line bg-surface px-4 py-3 lg:flex-row lg:items-center">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <FilterSelect<string>
          label="学科"
          value={state.subject ?? 'all'}
          onChange={(value) => setUrlState({ subject: value === 'all' ? null : value }, { replace: true })}
          options={[{ value: 'all', label: '全部学科' }, ...index.subjects.map((subject) => ({ value: subject.id, label: subject.name }))]}
        />
        {children}
      </div>
      <div className="flex items-center gap-3 lg:ml-auto">
        <span className="shrink-0 text-[12.5px] text-ink-faint tabular-nums" aria-live="polite">
          {resultText}
        </span>
        <KeywordInput value={state.q} onChange={(q) => setUrlState({ q }, { replace: true })} placeholder={placeholder} />
      </div>
    </div>
  );
}
