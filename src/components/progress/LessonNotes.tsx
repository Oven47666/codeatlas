import { useId, useState, type KeyboardEvent } from 'react';
import { useAdapters, useProgressSnapshot } from '@/app/adapters-context';
import { AppLink } from '@/app/AppLink';
import { isActiveNote } from '@/core/progress/reducers';
import { isMacPlatform } from '@/components/layout/TopBar';
import { formatDateTime } from '@/lib/labels';
import { ROUTES } from '@/lib/routes';

/**
 * 知识点笔记：纯文本，只保存在本浏览器的进度存储中，随 JSON 备份一起导出。
 *
 * 编辑中的草稿与已保存内容分开维护：已保存内容在别处发生变化（其他标签页、导入备份）时，
 * 如果当前没有未保存的修改，草稿跟随更新；有修改时保留用户正在输入的内容。
 */
export function LessonNotes({ lessonId }: { lessonId: string }) {
  const { progress } = useAdapters();
  const snapshot = useProgressSnapshot();
  const note = snapshot.notes[lessonId];
  const saved = isActiveNote(note) ? note : undefined;
  const savedContent = saved?.content ?? '';
  const [state, setState] = useState({ base: savedContent, draft: savedContent });
  const inputId = useId();
  const hintId = useId();

  if (state.base !== savedContent) {
    setState(state.draft === state.base ? { base: savedContent, draft: savedContent } : { base: savedContent, draft: state.draft });
  }

  const dirty = state.draft !== state.base;
  const save = (): void => void progress.saveNote(lessonId, state.draft);
  const shortcut = isMacPlatform() ? '⌘ + Enter' : 'Ctrl + Enter';

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      if (dirty) save();
    }
  };

  return (
    <div className="rounded-lg border border-line bg-surface">
      <label htmlFor={inputId} className="sr-only">
        本节笔记
      </label>
      <textarea
        id={inputId}
        value={state.draft}
        onChange={(event) => setState({ base: state.base, draft: event.target.value })}
        onKeyDown={onKeyDown}
        aria-describedby={hintId}
        rows={5}
        placeholder="记下自己的理解、踩过的坑或想回头再看的地方。"
        className="block w-full resize-y rounded-t-lg bg-transparent px-4 py-3 text-[14.5px] leading-relaxed text-ink placeholder:text-ink-faint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
      />
      <div className="flex flex-col gap-2 border-t border-line px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p id={hintId} className="text-[13px] text-ink-muted" role="status">
          {dirty ? (
            <span className="font-medium text-eco">有未保存的修改，按 {shortcut} 或点击保存。</span>
          ) : saved ? (
            <>保存于 {formatDateTime(saved.updatedAt)}</>
          ) : (
            <>
              笔记只保存在这个浏览器里，可以在
              <AppLink to={ROUTES.progress} className="mx-0.5 text-accent hover:underline">
                学习记录
              </AppLink>
              中随进度一起导出备份。
            </>
          )}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          {saved && (
            <button
              type="button"
              onClick={() => void progress.deleteNote(lessonId)}
              className="h-7 rounded-md px-2.5 text-[12.5px] text-ink-muted hover:bg-danger-soft hover:text-danger"
            >
              删除笔记
            </button>
          )}
          <button
            type="button"
            onClick={save}
            disabled={!dirty}
            className="h-7 rounded-md bg-accent px-3 text-[12.5px] font-medium text-white hover:opacity-90 disabled:cursor-default disabled:opacity-40 dark:text-canvas"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
