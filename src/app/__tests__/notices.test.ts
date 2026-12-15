import { describe, expect, it, vi } from 'vitest';
import { AdapterError } from '../../adapters/shared/errors';
import { appNotices, reportAdapterError } from '../notices';

describe('存储告警', () => {
  it('同一条消息只保留一条，可以单独关闭，并通知订阅者', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const listener = vi.fn();
    const unsubscribe = appNotices.subscribe(listener);

    reportAdapterError(new AdapterError('STORAGE', '保存学习进度失败'));
    reportAdapterError(new AdapterError('STORAGE', '保存学习进度失败'));
    reportAdapterError(new AdapterError('INVALID_DATA', '本地学习进度数据已损坏'));

    const notices = appNotices.getSnapshot();
    expect(notices.map((notice) => notice.message)).toEqual(['保存学习进度失败', '本地学习进度数据已损坏']);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledTimes(3);

    const first = notices[0];
    if (!first) throw new Error('缺少告警');
    appNotices.dismiss(first.id);
    expect(appNotices.getSnapshot().map((notice) => notice.message)).toEqual(['本地学习进度数据已损坏']);

    unsubscribe();
    warn.mockRestore();
  });
});
