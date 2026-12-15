import { clsx, type ClassValue } from 'clsx';

/** 条件类名拼接。 */
export function cn(...values: ClassValue[]): string {
  return clsx(values);
}
