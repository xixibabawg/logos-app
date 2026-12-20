import { DeepDiveModuleKey } from '../types';

export const ALL_MODULE_KEYS: DeepDiveModuleKey[] = [
  'overview',
  'author',
  'background',
  'chapters',
  'concepts',
  'quotes',
  'essay',
];

export const MODULE_LABELS: Record<DeepDiveModuleKey, { short: string; full: string }> = {
  overview: { short: '概览', full: '著作概览' },
  author: { short: '作者', full: '作者与学术脉络' },
  background: { short: '背景', full: '成书背景' },
  chapters: { short: '逐章', full: '逐章精要' },
  concepts: { short: '核心思想', full: '核心思想提炼' },
  quotes: { short: '金句', full: '原典金句汇总' },
  essay: { short: '深度论文', full: '权威期刊水准深度解读论文' },
};

export function calculateReadingProgress(readModules: DeepDiveModuleKey[]): number {
  const unique = new Set(readModules);
  return Math.round((unique.size / ALL_MODULE_KEYS.length) * 100);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getAccentClasses(accent?: string): {
  badge: string;
  bar: string;
  border: string;
  text: string;
} {
  switch (accent) {
    case 'ultramarine':
      return {
        badge: 'bg-ultramarine/10 text-ultramarine dark:bg-ultramarine/25 dark:text-blue-300',
        bar: 'bg-ultramarine',
        border: 'border-ultramarine/30',
        text: 'text-ultramarine dark:text-blue-300',
      };
    case 'olive':
      return {
        badge: 'bg-emerald-900/10 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-300',
        bar: 'bg-emerald-800',
        border: 'border-emerald-800/30',
        text: 'text-emerald-900 dark:text-emerald-300',
      };
    case 'ochre':
      return {
        badge: 'bg-amber-900/10 text-amber-900 dark:bg-amber-900/30 dark:text-amber-300',
        bar: 'bg-amber-800',
        border: 'border-amber-800/30',
        text: 'text-amber-900 dark:text-amber-300',
      };
    case 'cinnabar':
    default:
      return {
        badge: 'bg-cinnabar/10 text-cinnabar dark:bg-cinnabar/25 dark:text-red-300',
        bar: 'bg-cinnabar',
        border: 'border-cinnabar/30',
        text: 'text-cinnabar dark:text-red-300',
      };
  }
}
