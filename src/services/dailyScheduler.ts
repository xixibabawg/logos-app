import { CANON_POOL } from '../data/canonPool';
import { CanonEntry, Monograph } from '../types';

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDayOfYear(dateStr?: string): number {
  const d = dateStr ? new Date(dateStr) : new Date();
  const start = new Date(d.getFullYear(), 0, 0);
  const diff = d.getTime() - start.getTime();
  return Math.floor(diff / 86400000);
}

/**
 * 获取今日主推精读著作：
 * 1. 优先展示 dispatchDate === 今日 的著作
 * 2. 否则按日期确定性轮换现有书库中的著作，保证每天都有一部主推精读
 */
export function selectTodayMonograph(monographs: Monograph[]): Monograph | null {
  if (monographs.length === 0) return null;
  const today = getTodayDateStr();
  const exact = monographs.find((m) => m.dispatchDate === today);
  if (exact) return exact;

  const sorted = [...monographs].sort((a, b) => b.createdAt - a.createdAt);
  const idx = getDayOfYear(today) % sorted.length;
  return sorted[idx];
}

/**
 * 从 54 部经典候选池中推荐今日尚未生成的下一部跨学科著作
 */
export function getRecommendedCanonForToday(existingMonographs: Monograph[]): CanonEntry {
  const existingTitles = new Set(existingMonographs.map((m) => m.title.trim()));
  const candidates = CANON_POOL.filter((c) => !existingTitles.has(c.title.trim()));
  const pool = candidates.length > 0 ? candidates : CANON_POOL;
  const idx = getDayOfYear() % pool.length;
  return pool[idx];
}

export function formatChineseDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[0]}年${Number(parts[1])}月${Number(parts[2])}日`;
}
