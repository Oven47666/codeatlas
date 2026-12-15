import { BACKUP_FORMAT, PROGRESS_SCHEMA_VERSION } from '../../types';
import type { IProgressBackup, IProgressSnapshot, IsoDateTime } from '../../types';
import { progressBackupSchema } from '../../types/schemas/progress.schema';
import { AdapterError, formatZodIssues } from '../shared/errors';

export interface IAppInfo {
  name: string;
  version: string;
}

export const DEFAULT_APP_INFO: IAppInfo = { name: 'CodeAtlas', version: '0.1.0' };

export function createBackup(snapshot: IProgressSnapshot, exportedAt: IsoDateTime, app: IAppInfo = DEFAULT_APP_INFO): IProgressBackup {
  return {
    format: BACKUP_FORMAT,
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    exportedAt,
    app: { ...app },
    data: snapshot,
  };
}

/** 序列化为带缩进的 JSON，便于用户查看与版本管理。 */
export function serializeBackup(backup: IProgressBackup): string {
  return `${JSON.stringify(backup, null, 2)}\n`;
}

/** 备份文件名，例如 `codeatlas-progress-2026-12-14.json`。 */
export function backupFileName(exportedAt: IsoDateTime): string {
  return `codeatlas-progress-${exportedAt.slice(0, 10)}.json`;
}

/**
 * 解析并校验备份。接受 JSON 字符串或已解析对象。
 * 失败时抛出 AdapterError：INVALID_DATA（格式错误）或 VERSION_MISMATCH（来自更新版本）。
 */
export function parseBackup(input: unknown): IProgressBackup {
  let raw: unknown = input;
  if (typeof input === 'string') {
    try {
      raw = JSON.parse(input);
    } catch (cause) {
      throw new AdapterError('INVALID_DATA', '备份文件不是合法的 JSON', { cause });
    }
  }

  if (raw !== null && typeof raw === 'object') {
    const candidate = raw as { format?: unknown; schemaVersion?: unknown };
    if (candidate.format !== BACKUP_FORMAT) {
      throw new AdapterError('INVALID_DATA', '这不是 CodeAtlas 学习进度备份文件');
    }
    if (typeof candidate.schemaVersion === 'number' && candidate.schemaVersion > PROGRESS_SCHEMA_VERSION) {
      throw new AdapterError(
        'VERSION_MISMATCH',
        `备份来自更新版本（数据版本 ${candidate.schemaVersion}），请升级站点后再导入`,
      );
    }
  }

  const parsed = progressBackupSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AdapterError('INVALID_DATA', '备份文件内容不完整或已损坏', { details: formatZodIssues(parsed.error) });
  }
  return parsed.data;
}
