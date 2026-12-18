import { Download, FileUp, X } from 'lucide-react';
import { useId, useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { AdapterError, backupFileName, parseBackup, serializeBackup } from '@/adapters';
import { useAdapters, useProgressSnapshot } from '@/app/adapters-context';
import { AppLink } from '@/app/AppLink';
import { ReviewList } from '@/components/lesson/Practice';
import { useCatalog } from '@/app/catalog-context';
import { describeProgress, ProgressMeter } from '@/components/progress/ProgressMeter';
import { Badge, PRIORITY_COLOR_VARS } from '@/components/ui/Badge';
import { PageContainer, PageHeader, useDocumentTitle } from '@/components/ui/Page';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StationDot } from '@/components/ui/StationDot';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import {
  buildSubjectProgress,
  listBookmarkEntries,
  listNoteEntries,
  listRecentLessons,
  noteExcerpt,
  summarizeSnapshot,
  type ISnapshotSummary,
  type ISubjectProgress,
} from '@/features/progress/progress-overview';
import { cn } from '@/lib/cn';
import {
  BOOKMARK_KIND_LABELS,
  describeEngagement,
  formatDateTime,
  formatMinutes,
  formatPercent,
  IMPORT_MODE_LABELS,
  TRACK_LABELS,
} from '@/lib/labels';
import { lessonPath, subjectPath } from '@/lib/routes';
import type { IImportReport, IMergeCounter, IProgressBackup, ImportMode } from '@/types';

/** 备份文件通常只有几十 KB；超过这个大小基本可以确定选错了文件，不再读入内存。 */
const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

function Section({ id, title, description, children }: { id: string; title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-[19px] font-semibold tracking-tight text-ink">
        {title}
      </h2>
      {description && <p className="mt-1.5 max-w-3xl text-[13.5px] leading-relaxed text-ink-muted">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function SubjectProgressCard({ item }: { item: ISubjectProgress }) {
  const { subject, tracks } = item;
  return (
    <article className="rounded-xl border border-line bg-surface p-5">
      <div className="flex items-center gap-3">
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-subtle text-ink">
          <SubjectIcon name={subject.icon} size={18} />
        </span>
        <h3 className="min-w-0 flex-1 text-[16px] font-semibold text-ink">{subject.name}</h3>
        <AppLink to={subjectPath(subject.id)} className="text-[13px] text-accent hover:underline">
          查看学习路线
        </AppLink>
      </div>
      <dl className="mt-5 space-y-4">
        {tracks.map((stats) => {
          const percent = Math.round(stats.completionRate * 100);
          const remaining = stats.totalMinutes - stats.completedMinutes;
          return (
            <div key={stats.track}>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[13.5px] font-medium text-ink">{TRACK_LABELS[stats.track]}</dt>
                <dd className="text-[13.5px] text-ink tabular-nums">
                  <span className="font-semibold">{stats.completed}</span>
                  <span className="text-ink-faint"> / {stats.total}</span>
                  <span className="ml-2 inline-block w-10 text-right text-ink-muted">{formatPercent(stats.completionRate)}</span>
                </dd>
              </div>
              <div
                role="progressbar"
                aria-label={`${subject.name}${TRACK_LABELS[stats.track]}路线完成度`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                aria-valuetext={`${describeProgress(stats)}，完成 ${percent}%`}
                className="mt-1.5"
              >
                <ProgressMeter {...stats} tone={stats.track} />
              </div>
              <p className="mt-1.5 flex flex-wrap gap-x-4 text-[12.5px] text-ink-muted">
                <span>看过 {stats.opened} 个</span>
                <span>读完 {stats.readThrough} 个</span>
                <span>学习中 {stats.inProgress} 个</span>
                <span>{remaining > 0 ? `剩余约 ${formatMinutes(remaining)}` : '这条路线已全部完成'}</span>
              </p>
            </div>
          );
        })}
      </dl>
    </article>
  );
}

function SummaryList({ summary }: { summary: ISnapshotSummary }) {
  const items = [
    { label: '学习状态', value: `${summary.lessonRecords} 条`, hint: `已完成 ${summary.completed}，学习中 ${summary.inProgress}` },
    { label: '收藏', value: `${summary.bookmarks} 个` },
    { label: '笔记', value: `${summary.notes} 篇` },
    { label: '访问记录', value: `${summary.visits} 条` },
    { label: '随堂练习与词卡', value: `${summary.reviews} 条` },
    { label: '浏览进度', value: `${summary.reading} 条` },
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-[13px]">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-ink-faint">{item.label}</dt>
          <dd className="text-ink tabular-nums">
            {item.value}
            {item.hint && <span className="ml-1.5 text-ink-muted">{item.hint}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ExportPanel({ summary }: { summary: ISnapshotSummary }) {
  const { progress } = useAdapters();
  const [exported, setExported] = useState<string | null>(null);

  const exportNow = (): void => {
    const backup = progress.exportBackup();
    const fileName = backupFileName(backup.exportedAt);
    const url = URL.createObjectURL(new Blob([serializeBackup(backup)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    // 部分浏览器在 click 返回后才开始读取 Blob，延迟释放避免下载失败。
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExported(fileName);
  };

  return (
    <div className="flex flex-col rounded-xl border border-line bg-surface p-5">
      <h3 className="text-[15px] font-semibold text-ink">导出备份</h3>
      <p className="mt-1 text-[13.5px] leading-relaxed text-ink-muted">
        把本浏览器中的全部学习记录保存为一个 JSON 文件。换电脑、换浏览器或清理浏览器数据之前，先导出一份。
      </p>
      <div className="mt-4">
        <SummaryList summary={summary} />
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
        <button
          type="button"
          onClick={exportNow}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-[13px] font-medium text-white hover:opacity-90 dark:text-canvas"
        >
          <Download size={15} aria-hidden />
          导出 JSON 备份
        </button>
        <p role="status" className="text-[13px] text-ink-muted">
          {exported && (
            <>
              已生成 <span className="font-medium text-ink">{exported}</span>，请在浏览器的下载列表中查看。
            </>
          )}
        </p>
      </div>
    </div>
  );
}

type ImportState =
  | { step: 'idle' }
  | { step: 'preview'; fileName: string; text: string; backup: IProgressBackup }
  | { step: 'error'; fileName: string; message: string; details: readonly string[] }
  | { step: 'done'; fileName: string; report: IImportReport };

function describeError(error: unknown): { message: string; details: readonly string[] } {
  if (error instanceof AdapterError) return { message: error.message, details: error.details };
  return { message: error instanceof Error ? error.message : String(error), details: [] };
}

const REPORT_ROWS: readonly { key: keyof Omit<IImportReport, 'mode'>; label: string }[] = [
  { key: 'lessons', label: '学习状态' },
  { key: 'bookmarks', label: '收藏' },
  { key: 'notes', label: '笔记' },
  { key: 'visits', label: '访问记录' },
  { key: 'reading', label: '浏览进度' },
  { key: 'reviews', label: '随堂练习与词卡' },
];

function ImportReportTable({ report }: { report: IImportReport }) {
  const columns: readonly { key: keyof IMergeCounter; label: string }[] = [
    { key: 'added', label: '新增' },
    { key: 'updated', label: '更新' },
    { key: 'unchanged', label: '未变' },
    ...(report.mode === 'replace' ? [{ key: 'removed' as const, label: '移除' }] : []),
  ];
  return (
    <table className="mt-3 w-full text-left text-[13px] tabular-nums">
      <thead>
        <tr className="border-b border-line text-ink-faint">
          <th scope="col" className="py-1.5 pr-3 font-normal">
            类别
          </th>
          {columns.map((column) => (
            <th key={column.key} scope="col" className="py-1.5 pr-3 text-right font-normal">
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {REPORT_ROWS.map((row) => (
          <tr key={row.key} className="border-b border-line last:border-b-0">
            <th scope="row" className="py-1.5 pr-3 font-normal text-ink">
              {row.label}
            </th>
            {columns.map((column) => (
              <td key={column.key} className="py-1.5 pr-3 text-right text-ink">
                {report[row.key][column.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const MODE_DESCRIPTIONS: Record<ImportMode, string> = {
  merge: '逐条比较修改时间，保留较新的一份；本浏览器独有的记录不受影响。适合把另一台设备上的进度合并过来。',
  replace: '用备份替换本浏览器中的全部学习记录，备份里没有的记录会被删除。适合在新设备上完整恢复。',
};

function ImportPanel() {
  const { progress } = useAdapters();
  const [state, setState] = useState<ImportState>({ step: 'idle' });
  const [mode, setMode] = useState<ImportMode>('merge');
  const [busy, setBusy] = useState(false);
  const inputId = useId();

  const onFile = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = ''; // 允许再次选择同一个文件
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      setState({ step: 'error', fileName: file.name, message: '文件超过 5 MB，不是 CodeAtlas 学习记录备份', details: [] });
      return;
    }
    try {
      const text = await file.text();
      setState({ step: 'preview', fileName: file.name, text, backup: parseBackup(text) });
    } catch (error) {
      setState({ step: 'error', fileName: file.name, ...describeError(error) });
    }
  };

  const runImport = async (): Promise<void> => {
    if (state.step !== 'preview') return;
    setBusy(true);
    try {
      const report = await progress.importBackup(state.text, mode);
      setState({ step: 'done', fileName: state.fileName, report });
    } catch (error) {
      setState({ step: 'error', fileName: state.fileName, ...describeError(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col rounded-xl border border-line bg-surface p-5">
      <h3 className="text-[15px] font-semibold text-ink">从备份恢复</h3>
      <p className="mt-1 text-[13.5px] leading-relaxed text-ink-muted">
        选择之前导出的 JSON 文件。导入前会先校验文件内容并显示预览，确认后才会改动本浏览器中的记录。
      </p>

      <div className="mt-4">
        <input id={inputId} type="file" accept=".json,application/json" onChange={(event) => void onFile(event)} className="peer sr-only" />
        <label
          htmlFor={inputId}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-[13px] font-medium text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-accent hover:border-line-strong"
        >
          <FileUp size={15} aria-hidden />
          {state.step === 'idle' ? '选择备份文件' : '重新选择文件'}
        </label>
      </div>

      <div aria-live="polite">
        {state.step === 'preview' && (
          <div className="mt-4 rounded-lg border border-line bg-subtle/40 p-4">
            <p className="text-[13.5px] text-ink">
              <span className="font-medium">{state.fileName}</span>
              <span className="ml-2 text-ink-muted">导出于 {formatDateTime(state.backup.exportedAt)}</span>
            </p>
            <div className="mt-3">
              <SummaryList summary={summarizeSnapshot(state.backup.data)} />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <SegmentedControl<ImportMode>
                label="导入方式"
                size="sm"
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'merge', label: `${IMPORT_MODE_LABELS.merge}（推荐）` },
                  { value: 'replace', label: IMPORT_MODE_LABELS.replace },
                ]}
              />
            </div>
            <p className={cn('mt-2 text-[13px] leading-relaxed', mode === 'replace' ? 'text-danger' : 'text-ink-muted')}>
              {MODE_DESCRIPTIONS[mode]}
            </p>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => void runImport()}
                disabled={busy}
                className={cn(
                  'h-8 rounded-md px-3 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50 dark:text-canvas',
                  mode === 'replace' ? 'bg-danger' : 'bg-accent',
                )}
              >
                {mode === 'replace' ? '覆盖并导入' : '合并导入'}
              </button>
              <button
                type="button"
                onClick={() => setState({ step: 'idle' })}
                className="h-8 rounded-md px-3 text-[13px] text-ink-muted hover:bg-subtle hover:text-ink"
              >
                取消
              </button>
            </div>
          </div>
        )}

        {state.step === 'error' && (
          <div className="mt-4 rounded-lg border border-danger/30 bg-danger-soft p-4 text-[13.5px]">
            <p className="font-medium text-danger">没有导入 {state.fileName}：{state.message}</p>
            {state.details.length > 0 && (
              <ul className="mt-2 list-disc space-y-0.5 pl-5 text-[12.5px] text-ink-muted">
                {state.details.slice(0, 5).map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
                {state.details.length > 5 && <li>另有 {state.details.length - 5} 处问题</li>}
              </ul>
            )}
            <p className="mt-2 text-[13px] text-ink-muted">本浏览器中的学习记录没有任何改动。</p>
          </div>
        )}

        {state.step === 'done' && (
          <div className="mt-4 rounded-lg border border-mvp/30 bg-mvp-soft/60 p-4">
            <p className="text-[13.5px] font-medium text-mvp">
              已按“{IMPORT_MODE_LABELS[state.report.mode]}”方式导入 {state.fileName}
            </p>
            <ImportReportTable report={state.report} />
          </div>
        )}
      </div>
    </div>
  );
}

function ResetPanel() {
  const { progress } = useAdapters();
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-danger/30 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h3 className="text-[15px] font-semibold text-ink">清空学习记录</h3>
        <p className="mt-1 text-[13.5px] leading-relaxed text-ink-muted">
          删除本浏览器中的全部学习状态、自检勾选、随堂练习、词卡、收藏、笔记与访问记录，无法撤销。清空前建议先导出备份。
        </p>
        {done && (
          <p role="status" className="mt-1 text-[13px] font-medium text-mvp">
            已清空。
          </p>
        )}
      </div>
      {confirming ? (
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void progress.reset().then(() => {
                setConfirming(false);
                setDone(true);
              });
            }}
            className="h-8 rounded-md bg-danger px-3 text-[13px] font-medium text-white hover:opacity-90 dark:text-canvas"
          >
            确认清空
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="h-8 rounded-md px-3 text-[13px] text-ink-muted hover:bg-subtle hover:text-ink"
          >
            取消
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setDone(false);
            setConfirming(true);
          }}
          className="h-8 shrink-0 rounded-md border border-danger/40 px-3 text-[13px] font-medium text-danger hover:bg-danger-soft"
        >
          清空学习记录
        </button>
      )}
    </div>
  );
}

export function ProgressPage() {
  useDocumentTitle('学习记录');
  const index = useCatalog();
  const snapshot = useProgressSnapshot();
  const { progress } = useAdapters();

  const subjects = useMemo(() => buildSubjectProgress(index, snapshot), [index, snapshot]);
  const recent = useMemo(() => listRecentLessons(index, snapshot), [index, snapshot]);
  const bookmarks = useMemo(() => listBookmarkEntries(index, snapshot), [index, snapshot]);
  const notes = useMemo(() => listNoteEntries(index, snapshot), [index, snapshot]);
  const summary = useMemo(() => summarizeSnapshot(snapshot), [snapshot]);

  return (
    <PageContainer wide>
      <PageHeader
        title="学习记录"
        description="学习状态、自检勾选、随堂练习、词卡、收藏与笔记都按知识点只存一份，保存在这个浏览器里，不会上传到任何服务器。"
      />

      <div className="space-y-12">
        <ReviewList />
        <Section
          id="progress-tracks"
          title="学习进度"
          description="两条路线共用同一份记录：在最小要求路线中完成的知识点，在全知识路线里同样算作完成，反过来也一样。"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {subjects.map((item) => (
              <SubjectProgressCard key={item.subject.id} item={item} />
            ))}
          </div>
        </Section>

        <Section id="progress-backup" title="备份与恢复">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <ExportPanel summary={summary} />
            <ImportPanel />
          </div>
        </Section>

        <div className="grid grid-cols-1 gap-x-10 gap-y-12 lg:grid-cols-2">
          <Section id="progress-recent" title="最近学习">
            {recent.length === 0 ? (
              <p className="text-[13.5px] text-ink-muted">还没有打开过任何知识点。</p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {recent.map(({ lesson, visitedAt, engagement, readPercent }) => (
                  <li key={lesson.id} className="flex items-center gap-3 py-2.5">
                    <StationDot
                      engagement={engagement}
                      readPercent={readPercent}
                      color={PRIORITY_COLOR_VARS[lesson.priority]}
                      size={13}
                    />
                    <div className="min-w-0 flex-1">
                      <AppLink
                        to={lessonPath(lesson.subjectId, lesson.slug)}
                        className="block truncate text-[14px] text-ink hover:text-accent"
                      >
                        {lesson.title}
                      </AppLink>
                      <p className="text-[12px] text-ink-faint">
                        {index.subjectById.get(lesson.subjectId)?.name} · {describeEngagement(engagement, readPercent)}
                      </p>
                    </div>
                    <time dateTime={visitedAt} className="shrink-0 text-[12px] text-ink-faint tabular-nums">
                      {formatDateTime(visitedAt)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section id="progress-bookmarks" title="收藏">
            {bookmarks.length === 0 ? (
              <p className="text-[13.5px] text-ink-muted">知识点页与实战案例页标题旁的“收藏”按钮会把内容加到这里。</p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {bookmarks.map((entry) => (
                  <li key={entry.key} className="flex items-center gap-3 py-2.5">
                    <Badge tone="neutral" className="w-16 justify-center">
                      {BOOKMARK_KIND_LABELS[entry.kind]}
                    </Badge>
                    <div className="min-w-0 flex-1">
                      {entry.target ? (
                        <AppLink to={entry.target} className="block truncate text-[14px] text-ink hover:text-accent">
                          {entry.title}
                        </AppLink>
                      ) : (
                        <span className="block truncate text-[14px] text-ink-muted">{entry.title}</span>
                      )}
                      <p className="truncate text-[12px] text-ink-faint">{entry.context}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void progress.setBookmark(entry.kind, entry.targetId, false)}
                      aria-label={`取消收藏：${entry.title}`}
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-ink-faint hover:bg-subtle hover:text-ink"
                    >
                      <X size={14} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <Section id="progress-notes" title="笔记">
          {notes.length === 0 ? (
            <p className="text-[13.5px] text-ink-muted">每个知识点页底部都有“我的笔记”，写下的内容会汇总到这里。</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {notes.map((note) => (
                <li key={note.lessonId} className="rounded-lg border border-line bg-surface px-4 py-3">
                  {note.lesson ? (
                    <AppLink
                      to={{ pathname: lessonPath(note.lesson.subjectId, note.lesson.slug), hash: 'lesson-notes' }}
                      className="text-[14px] font-medium text-ink hover:text-accent"
                    >
                      {note.lesson.title}
                    </AppLink>
                  ) : (
                    <span className="text-[14px] font-medium text-ink-muted">{note.lessonId}（当前版本中已没有这个知识点）</span>
                  )}
                  <p className="mt-1 text-[13.5px] leading-relaxed text-ink-muted">{noteExcerpt(note.content)}</p>
                  <time dateTime={note.updatedAt} className="mt-1.5 block text-[12px] text-ink-faint">
                    {formatDateTime(note.updatedAt)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <ResetPanel />
      </div>
    </PageContainer>
  );
}
