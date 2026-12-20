import React, { useMemo, useState } from 'react';
import { BookMarked, CheckCircle2, Search, Sparkles, Trash2 } from 'lucide-react';
import { ALL_DISCIPLINES, CanonEntry, Discipline, Monograph } from '../types';
import { CANON_POOL } from '../data/canonPool';
import { getAccentClasses } from '../utils/format';
import { BookCoverArt } from './visuals/BookCoverArt';

interface LibraryViewProps {
  monographs: Monograph[];
  onSelectMonograph: (monograph: Monograph) => void;
  onDeleteMonograph: (id: string) => void;
  onOpenGenerate: (preset?: Partial<CanonEntry>) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  monographs,
  onSelectMonograph,
  onDeleteMonograph,
  onOpenGenerate,
}) => {
  const [subTab, setSubTab] = useState<'saved' | 'canon'>('saved');
  const [query, setQuery] = useState('');
  const [discipline, setDiscipline] = useState<Discipline | '全部'>('全部');

  const existingTitleSet = useMemo(
    () => new Set(monographs.map((m) => m.title.trim())),
    [monographs]
  );

  const filteredSaved = useMemo(() => {
    const q = query.trim().toLowerCase();
    return monographs
      .filter((m) => (discipline === '全部' ? true : m.discipline === discipline))
      .filter(
        (m) =>
          !q ||
          m.title.toLowerCase().includes(q) ||
          m.originalTitle.toLowerCase().includes(q) ||
          m.author.toLowerCase().includes(q) ||
          m.thesisStatement.toLowerCase().includes(q)
      )
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [monographs, discipline, query]);

  const filteredCanon = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CANON_POOL.filter((c) => (discipline === '全部' ? true : c.discipline === discipline)).filter(
      (c) =>
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.originalTitle.toLowerCase().includes(q) ||
        c.author.toLowerCase().includes(q) ||
        c.tagline.toLowerCase().includes(q)
    );
  }, [discipline, query]);

  return (
    <div className="mx-auto max-w-2xl px-4 pb-6 pt-3">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-xl font-bold text-ink dark:text-night-text">学术书库</h1>
          <p className="text-xs text-ink-subtle dark:text-night-muted">
            已收藏 {monographs.length} 部精读档案 · 内置 {CANON_POOL.length} 部经典候选书目
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenGenerate()}
          className="inline-flex items-center gap-1.5 rounded-full bg-cinnabar px-3 py-1.5 text-xs font-medium text-paper"
        >
          <Sparkles className="h-3.5 w-3.5" />
          自定义书目
        </button>
      </header>

      {/* 二级切换 */}
      <div className="mb-3 grid grid-cols-2 rounded-xl border border-paper-border bg-paper-warm p-1 dark:border-night-border dark:bg-night-surface">
        <button
          type="button"
          onClick={() => setSubTab('saved')}
          className={`rounded-lg py-2 text-xs font-medium transition ${
            subTab === 'saved'
              ? 'bg-paper-card text-ink shadow-sm dark:bg-night-elevated dark:text-night-text'
              : 'text-ink-muted dark:text-night-muted'
          }`}
        >
          我的精读库 ({monographs.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('canon')}
          className={`rounded-lg py-2 text-xs font-medium transition ${
            subTab === 'canon'
              ? 'bg-paper-card text-ink shadow-sm dark:bg-night-elevated dark:text-night-text'
              : 'text-ink-muted dark:text-night-muted'
          }`}
        >
          经典候选池 ({CANON_POOL.length})
        </button>
      </div>

      {/* 搜索框 */}
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索书名、外文原名、作者或关键词…"
          className="w-full rounded-xl border border-paper-border bg-paper-card py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
        />
      </div>

      {/* 学科筛选 */}
      <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {(['全部', ...ALL_DISCIPLINES] as const).map((disc) => (
          <button
            key={disc}
            type="button"
            onClick={() => setDiscipline(disc)}
            className={`shrink-0 rounded-full px-3 py-1 text-xs transition ${
              discipline === disc
                ? 'bg-ink text-paper dark:bg-night-text dark:text-night font-medium'
                : 'border border-paper-border bg-paper-card text-ink-muted dark:border-night-border dark:bg-night-surface dark:text-night-muted'
            }`}
          >
            {disc}
          </button>
        ))}
      </div>

      {subTab === 'saved' ? (
        <div className="space-y-3">
          {filteredSaved.map((item) => {
            const acc = getAccentClasses(item.coverAccent);
            return (
              <div
                key={item.id}
                onClick={() => onSelectMonograph(item)}
                className="flex cursor-pointer gap-3.5 rounded-xl border border-paper-border bg-paper-card p-3.5 transition hover:border-cinnabar/40 dark:border-night-border dark:bg-night-surface"
              >
                <BookCoverArt
                  title={item.title}
                  author={item.author}
                  publishYear={item.publishYear}
                  discipline={item.discipline}
                  accent={item.coverAccent}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${acc.badge}`}>
                        {item.discipline}
                      </span>
                      {item.isSeed && (
                        <span className="rounded-full bg-paper-warm px-2 py-0.5 text-[10px] text-ink-subtle dark:bg-night-elevated dark:text-night-muted">
                          内置典范
                        </span>
                      )}
                      {item.hasLocalBook && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-900/10 px-2 py-0.5 text-[10px] text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                          <BookMarked className="h-3 w-3" />
                          原著已关联
                        </span>
                      )}
                    </div>
                    {!item.isSeed && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm(`确定从本地书库删除《${item.title}》吗？`)) {
                            onDeleteMonograph(item.id);
                          }
                        }}
                        className="rounded-md p-1 text-ink-subtle hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
                        aria-label="删除著作"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <h3 className="mt-1.5 truncate font-serif text-base font-bold text-ink dark:text-night-text">
                    《{item.title}》
                  </h3>
                  <p className="truncate text-xs text-ink-muted dark:text-night-muted">
                    {item.author} · {item.publishYear}
                  </p>
                  <p className="mt-1.5 line-clamp-2 font-serif text-xs leading-relaxed text-ink/80 dark:text-night-text/80">
                    {item.thesisStatement}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredCanon.map((entry) => {
            const alreadyInLib = existingTitleSet.has(entry.title.trim());
            const matchedMono = alreadyInLib
              ? monographs.find((m) => m.title.trim() === entry.title.trim())
              : null;

            return (
              <div
                key={entry.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-paper-border bg-paper-card p-3.5 dark:border-night-border dark:bg-night-surface"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-paper-warm px-2 py-0.5 text-[10px] font-medium text-ink-muted dark:bg-night-elevated dark:text-night-muted">
                      {entry.discipline}
                    </span>
                    <span className="text-[11px] text-ink-subtle dark:text-night-muted">
                      {entry.publishYear}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-serif text-base font-bold text-ink dark:text-night-text">
                    《{entry.title}》
                  </h3>
                  <p className="text-xs text-ink-muted dark:text-night-muted">
                    {entry.author} · <span className="italic">{entry.originalTitle}</span>
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink/80 dark:text-night-text/80">
                    {entry.tagline}
                  </p>
                </div>

                {matchedMono ? (
                  <button
                    type="button"
                    onClick={() => onSelectMonograph(matchedMono)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-900/10 px-2.5 py-1.5 text-xs font-medium text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    去精读
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenGenerate(entry)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-cinnabar/40 px-2.5 py-1.5 text-xs font-medium text-cinnabar transition hover:bg-cinnabar hover:text-paper dark:border-[#D97A66]/40 dark:text-[#D97A66]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    生成精读
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
