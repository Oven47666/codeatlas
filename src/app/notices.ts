import { useSyncExternalStore } from 'react';
import type { AdapterError } from '@/adapters';

/**
 * 适配器的非致命告警（localStorage 不可用、本地数据损坏、写入失败等）。
 *
 * 这类问题不应打断学习，但用户必须知道“进度可能没有保存”，才会及时导出备份。
 * 告警在适配器创建时（React 渲染之前）就可能产生，所以放在模块级存储中，由页面顶部的提示条订阅。
 * 同样的消息只保留一条：例如存储已满时每次写入都会失败，不应堆出一串相同的提示。
 */
export interface IAppNotice {
  id: number;
  message: string;
}

type Listener = () => void;

class NoticeStore {
  private notices: readonly IAppNotice[] = [];
  private nextId = 1;
  private readonly listeners = new Set<Listener>();

  readonly getSnapshot = (): readonly IAppNotice[] => this.notices;

  readonly subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  push(message: string): void {
    if (this.notices.some((notice) => notice.message === message)) return;
    this.notices = [...this.notices, { id: this.nextId++, message }];
    this.emit();
  }

  dismiss(id: number): void {
    const next = this.notices.filter((notice) => notice.id !== id);
    if (next.length === this.notices.length) return;
    this.notices = next;
    this.emit();
  }

  private emit(): void {
    for (const listener of [...this.listeners]) listener();
  }
}

export const appNotices = new NoticeStore();

/** 适配器 onError 回调：控制台保留完整细节，界面只显示面向用户的消息。 */
export function reportAdapterError(error: AdapterError): void {
  console.warn('[CodeAtlas]', error);
  appNotices.push(error.message);
}

export function useAppNotices(): readonly IAppNotice[] {
  return useSyncExternalStore(appNotices.subscribe, appNotices.getSnapshot, appNotices.getSnapshot);
}
