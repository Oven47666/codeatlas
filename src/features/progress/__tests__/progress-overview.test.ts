import { describe, expect, it } from 'vitest';
import pythonPackage from '@content/python/index';
import sqlPackage from '@content/sql/index';
import { MemoryProgressStore } from '../../../adapters/progress/base-progress-store';
import { serializeBackup } from '../../../adapters/progress/backup';
import { assembleCatalog } from '../../../core/catalog';
import type { BookmarkKind, IBookmark, ILessonProgress, IProgressSnapshot } from '../../../types';
import { buildCatalogIndex, getTrackLessons } from '../../catalog/catalog-index';
import {
  buildSubjectProgress,
  listBookmarkEntries,
  listNoteEntries,
  listRecentLessons,
  noteExcerpt,
  summarizeSnapshot,
} from '../progress-overview';

const index = buildCatalogIndex(assembleCatalog([pythonPackage, sqlPackage]));
const T0 = '2026-12-14T08:00:00.000Z';

function snapshot(partial: Partial<IProgressSnapshot> = {}): IProgressSnapshot {
  return { schemaVersion: 1, lessons: {}, visits: {}, reading: {}, reviews: {}, bookmarks: {}, notes: {}, updatedAt: T0, ...partial };
}

function done(lessonId: string): ILessonProgress {
  return { lessonId, status: 'completed', checkedItemIds: [], completionSource: 'manual', completedAt: T0, updatedAt: T0 };
}

function bookmark(kind: BookmarkKind, targetId: string, createdAt: string, deletedAt: string | null = null): IBookmark {
  return { key: `${kind}:${targetId}`, kind, targetId, createdAt, updatedAt: deletedAt ?? createdAt, deletedAt };
}

function trackCounts(snap: IProgressSnapshot, subjectId: string) {
  const item = buildSubjectProgress(index, snap).find((entry) => entry.subject.id === subjectId);
  return Object.fromEntries((item?.tracks ?? []).map((stats) => [stats.track, `${stats.completed}/${stats.total}`]));
}

describe('学习进度：两条路线共用按 lessonId 存储的一份记录', () => {
  it('核心知识点完成后同时计入两条路线，进阶知识点只计入全知识路线', () => {
    const mvpTotal = getTrackLessons(index, 'python', 'mvp').length;
    const fullTotal = getTrackLessons(index, 'python', 'full').length;
    const snap = snapshot({ lessons: { 'py-uv-venv': done('py-uv-venv'), 'py-decorators': done('py-decorators') } });
    expect(trackCounts(snap, 'python')).toEqual({ mvp: `1/${mvpTotal}`, full: `2/${fullTotal}` });
    expect(trackCounts(snap, 'sql')).toEqual({
      mvp: `0/${getTrackLessons(index, 'sql', 'mvp').length}`,
      full: `0/${getTrackLessons(index, 'sql', 'full').length}`,
    });
  });

  it('目录中已不存在的知识点记录不计入进度', () => {
    const snap = snapshot({ lessons: { 'py-removed-lesson': done('py-removed-lesson') } });
    expect(buildSubjectProgress(index, snap).every((item) => item.tracks.every((stats) => stats.completed === 0))).toBe(true);
  });

  it('轨道按先最小要求、后全知识排列', () => {
    expect(buildSubjectProgress(index, snapshot()).map((item) => item.tracks.map((stats) => stats.track))).toEqual([
      ['mvp', 'full'],
      ['mvp', 'full'],
    ]);
  });
});

describe('最近学习、收藏与笔记', () => {
  it('最近学习按访问时间倒序，跳过未知知识点并限制条数', () => {
    const snap = snapshot({
      visits: {
        'py-uv-venv': '2026-12-14T08:00:00.000Z',
        'sql-group-by': '2026-12-14T09:30:00.000Z',
        'py-removed-lesson': '2026-12-14T10:00:00.000Z',
        'py-dict-set': '2026-12-13T20:00:00.000Z',
      },
      lessons: { 'sql-group-by': done('sql-group-by') },
    });
    const recent = listRecentLessons(index, snap, 2);
    expect(recent.map((item) => [item.lesson.id, item.status])).toEqual([
      ['sql-group-by', 'completed'],
      ['py-uv-venv', 'not_started'],
    ]);
  });

  it('五类收藏都能解析到标题与站内链接，已取消的收藏不显示', () => {
    const snap = snapshot({
      bookmarks: Object.fromEntries(
        [
          bookmark('lesson', 'py-dict-set', '2026-12-14T08:05:00.000Z'),
          bookmark('case', 'py-case-order-summary', '2026-12-14T08:04:00.000Z'),
          bookmark('resource', 'res-py-docs-zh', '2026-12-14T08:03:00.000Z'),
          bookmark('snippet', 'py-dict-count', '2026-12-14T08:02:00.000Z'),
          bookmark('cheatsheet', 'sql-cs-top-n', '2026-12-14T08:01:00.000Z'),
          bookmark('lesson', 'sql-left-join', '2026-12-14T07:00:00.000Z', '2026-12-14T07:30:00.000Z'),
        ].map((item) => [item.key, item]),
      ),
    });
    const entries = listBookmarkEntries(index, snap);
    expect(entries.map((entry) => entry.kind)).toEqual(['lesson', 'case', 'resource', 'snippet', 'cheatsheet']);
    expect(entries.map((entry) => entry.target)).toEqual([
      { pathname: '/learn/python/dict-set' },
      { pathname: '/projects/py-case-order-summary' },
      { pathname: '/resources', hash: 'res-res-py-docs-zh' },
      { pathname: '/learn/python/dict-set', hash: 'snippet-py-dict-count' },
      { pathname: '/cheatsheets', params: { subject: 'sql' }, hash: 'cs-sql-cs-top-n' },
    ]);
    expect(entries[0]?.title).toBe('字典与集合');
    expect(entries[3]?.context).toBe('字典与集合');
  });

  it('目标已不在目录中的收藏仍然列出，但没有链接', () => {
    const item = bookmark('case', 'py-case-retired', T0);
    const [entry] = listBookmarkEntries(index, snapshot({ bookmarks: { [item.key]: item } }));
    expect(entry).toMatchObject({ title: 'py-case-retired', target: null });
  });

  it('笔记按修改时间倒序，已删除的不显示，未知知识点的笔记保留', () => {
    const snap = snapshot({
      notes: {
        'py-dict-set': { lessonId: 'py-dict-set', content: '集合判断成员是 O(1)', createdAt: T0, updatedAt: '2026-12-14T09:00:00.000Z', deletedAt: null },
        'sql-group-by': { lessonId: 'sql-group-by', content: '', createdAt: T0, updatedAt: T0, deletedAt: T0 },
        'py-old': { lessonId: 'py-old', content: '旧版本的笔记', createdAt: T0, updatedAt: '2026-12-14T10:00:00.000Z', deletedAt: null },
      },
    });
    const notes = listNoteEntries(index, snap);
    expect(notes.map((note) => [note.lessonId, note.lesson?.title ?? null])).toEqual([
      ['py-old', null],
      ['py-dict-set', '字典与集合'],
    ]);
  });

  it('笔记摘要合并空白并截断', () => {
    expect(noteExcerpt('第一行\n\n  第二行  ')).toBe('第一行 第二行');
    expect(noteExcerpt('一二三四五六', 4)).toBe('一二三四…');
  });
});

describe('导出 → 导入闭环', () => {
  it('在另一个存储中覆盖导入后，进度、收藏与笔记完全一致', async () => {
    const deviceA = new MemoryProgressStore(null, { now: () => new Date(T0) });
    await deviceA.setLessonStatus('py-uv-venv', 'completed');
    await deviceA.toggleChecklistItem({
      lessonId: 'sql-group-by',
      itemId: 'where-vs-having',
      checked: true,
      allItemIds: ['where-vs-having', 'group-rule'],
    });
    await deviceA.setBookmark('lesson', 'py-dict-set', true);
    await deviceA.saveNote('py-dict-set', '集合判断成员是 O(1)');
    await deviceA.recordVisit('sql-group-by');
    await deviceA.recordReading('sql-group-by', 70);
    const json = serializeBackup(deviceA.exportBackup());

    const deviceB = new MemoryProgressStore();
    await deviceB.setLessonStatus('sql-left-join', 'completed');
    const report = await deviceB.importBackup(json, 'replace');

    expect(report.lessons).toMatchObject({ added: 2, removed: 1 });
    const a = deviceA.getSnapshot();
    const b = deviceB.getSnapshot();
    expect(summarizeSnapshot(b)).toEqual(summarizeSnapshot(a));
    expect(summarizeSnapshot(b)).toEqual({
      lessonRecords: 2,
      completed: 1,
      inProgress: 1,
      bookmarks: 1,
      notes: 1,
      visits: 1,
      reading: 1,
      reviews: 0,
    });
    expect(b.reading).toEqual({ 'sql-group-by': 70 });
    expect(buildSubjectProgress(index, b)).toEqual(buildSubjectProgress(index, a));
    expect(listNoteEntries(index, b)).toEqual(listNoteEntries(index, a));
  });

  it('合并导入保留本机独有的记录', async () => {
    const source = new MemoryProgressStore(null, { now: () => new Date(T0) });
    await source.setLessonStatus('py-uv-venv', 'completed');
    const target = new MemoryProgressStore();
    await target.setLessonStatus('sql-left-join', 'completed');
    await target.importBackup(serializeBackup(source.exportBackup()), 'merge');
    expect(Object.keys(target.getSnapshot().lessons).sort()).toEqual(['py-uv-venv', 'sql-left-join']);
    expect(trackCounts(target.getSnapshot(), 'python').mvp?.startsWith('1/')).toBe(true);
    expect(trackCounts(target.getSnapshot(), 'sql').mvp?.startsWith('1/')).toBe(true);
  });
});
