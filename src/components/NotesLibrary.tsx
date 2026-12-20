import React, { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Download,
  FileJson,
  FileText,
  NotebookPen,
  Search,
  Trash2,
} from 'lucide-react';
import { ALL_DISCIPLINES, Discipline, Monograph, ReadingNote } from '../types';
import {
  exportFullDatabaseJson,
  exportNotesAsMarkdown,
  exportNotesAsTxt,
} from '../services/exportService';

interface NotesLibraryProps {
  notes: ReadingNote[];
  monographs: Monograph[];
  onEditNote: (note: ReadingNote) => void;
  onDeleteNote: (noteId: string) => Promise<void>;
  onJumpToMonograph: (monographId: string) => void;
  onToast: (msg: string) => void;
}

export const NotesLibrary: React.FC<NotesLibraryProps> = ({
  notes,
  monographs,
  onEditNote,
  onDeleteNote,
  onJumpToMonograph,
  onToast,
}) => {
  const [query, setQuery] = useState('');
  const [selectedBookId, setSelectedBookId] = useState<string>('all');
  const [selectedDiscipline, setSelectedDiscipline] = useState<Discipline | '全部'>('全部');
  const [selectedTag, setSelectedTag] = useState<string>('全部');

  const allTags = useMemo(() => {
    const set = new Set<string>();
    notes.forEach((n) => n.tags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes
      .filter((n) => (selectedBookId === 'all' ? true : n.monographId === selectedBookId))
      .filter((n) => (selectedDiscipline === '全部' ? true : n.discipline === selectedDiscipline))
      .filter((n) => (selectedTag === '全部' ? true : n.tags.includes(selectedTag)))
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.monographTitle.toLowerCase().includes(q) ||
          (n.quoteRef && n.quoteRef.toLowerCase().includes(q)) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [notes, query, selectedBookId, selectedDiscipline, selectedTag]);

  const currentMonograph = useMemo(
    () => monographs.find((m) => m.id === selectedBookId) || null,
    [monographs, selectedBookId]
  );

  const handleExportMd = async () => {
    if (filteredNotes.length === 0) {
      onToast('当前没有可导出的笔记');
      return;
    }
    try {
      const res = await exportNotesAsMarkdown(currentMonograph, filteredNotes);
      onToast(res.message);
    } catch (err) {
      onToast(err instanceof Error ? err.message : '导出失败');
    }
  };

  const handleExportTxt = async () => {
    if (filteredNotes.length === 0) {
      onToast('当前没有可导出的笔记');
      return;
    }
    try {
      const res = await exportNotesAsTxt(currentMonograph, filteredNotes);
      onToast(res.message);
    } catch (err) {
      onToast(err instanceof Error ? err.message : '导出失败');
    }
  };

  const handleExportJson = async () => {
    try {
      const res = await exportFullDatabaseJson();
      onToast(res.message);
    } catch (err) {
      onToast(err instanceof Error ? err.message : '备份导出失败');
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pb-6 pt-3">
      <header className="mb-4">
        <h1 className="font-serif text-xl font-bold text-ink dark:text-night-text">全局笔记库</h1>
        <p className="text-xs text-ink-subtle dark:text-night-muted">
          共沉淀 {notes.length} 条阅读札记 · 支持导出 Obsidian / Notion 规范 Markdown
        </p>
      </header>

      {/* 导出工具条 */}
      <div className="mb-4 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={handleExportMd}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-cinnabar/35 bg-cinnabar/10 py-2.5 text-xs font-medium text-cinnabar dark:border-[#D97A66]/40 dark:bg-cinnabar/20 dark:text-[#E28A77]"
        >
          <Download className="h-3.5 w-3.5" />
          导出 .md
        </button>
        <button
          type="button"
          onClick={handleExportTxt}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-paper-border bg-paper-card py-2.5 text-xs font-medium text-ink dark:border-night-border dark:bg-night-surface dark:text-night-text"
        >
          <FileText className="h-3.5 w-3.5" />
          导出 .txt
        </button>
        <button
          type="button"
          onClick={handleExportJson}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-paper-border bg-paper-card py-2.5 text-xs font-medium text-ink dark:border-night-border dark:bg-night-surface dark:text-night-text"
        >
          <FileJson className="h-3.5 w-3.5" />
          全库备份
        </button>
      </div>

      {/* 检索与筛选 */}
      <div className="mb-3 space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="全文检索笔记标题、正文、引文或标签…"
            className="w-full rounded-xl border border-paper-border bg-paper-card py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={selectedBookId}
            onChange={(e) => setSelectedBookId(e.target.value)}
            className="rounded-xl border border-paper-border bg-paper-card px-3 py-2 text-xs text-ink dark:border-night-border dark:bg-night-surface dark:text-night-text"
          >
            <option value="all">全部著作</option>
            {monographs.map((m) => (
              <option key={m.id} value={m.id}>
                《{m.title}》
              </option>
            ))}
          </select>

          <select
            value={selectedDiscipline}
            onChange={(e) => setSelectedDiscipline(e.target.value as Discipline | '全部')}
            className="rounded-xl border border-paper-border bg-paper-card px-3 py-2 text-xs text-ink dark:border-night-border dark:bg-night-surface dark:text-night-text"
          >
            <option value="全部">全部学科</option>
            {ALL_DISCIPLINES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {allTags.length > 0 && (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {['全部', ...allTags].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] transition ${
                  selectedTag === tag
                    ? 'bg-ink text-paper dark:bg-night-text dark:text-night'
                    : 'border border-paper-border bg-paper-card text-ink-muted dark:border-night-border dark:bg-night-surface dark:text-night-muted'
                }`}
              >
                {tag === '全部' ? '全部标签' : `#${tag}`}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 笔记列表 */}
      {filteredNotes.length === 0 ? (
        <div className="rounded-2xl border border-paper-border bg-paper-card p-10 text-center dark:border-night-border dark:bg-night-surface">
          <NotebookPen className="mx-auto h-8 w-8 text-ink-subtle/60" />
          <p className="mt-3 font-serif text-sm text-ink-muted dark:text-night-muted">
            暂无符合条件的笔记
          </p>
          <p className="mt-1 text-xs text-ink-subtle dark:text-night-muted">
            在精读著作、阅读期刊论文或原著划线时，可随时记录并同步至此。
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotes.map((note) => (
            <article
              key={note.id}
              className="rounded-2xl border border-paper-border bg-paper-card p-4 dark:border-night-border dark:bg-night-surface"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onJumpToMonograph(note.monographId)}
                    className="text-left text-[11px] font-medium text-cinnabar hover:underline dark:text-[#D97A66]"
                  >
                    《{note.monographTitle}》 · {note.monographAuthor}
                  </button>
                  <h3 className="mt-0.5 font-serif text-base font-bold text-ink dark:text-night-text">
                    {note.title}
                  </h3>
                  {note.sectionRef && (
                    <p className="text-[11px] text-ink-subtle dark:text-night-muted">
                      出处：{note.sectionRef}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => onEditNote(note)}
                    className="rounded-lg border border-paper-border px-2.5 py-1 text-[11px] text-ink-muted hover:text-ink dark:border-night-border dark:text-night-muted"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('确定删除这条笔记吗？')) {
                        onDeleteNote(note.id);
                      }
                    }}
                    className="rounded-lg p-1 text-ink-subtle hover:text-red-600"
                    aria-label="删除笔记"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {note.quoteRef && (
                <blockquote className="mt-2.5 border-l-2 border-cinnabar/60 bg-paper-warm/70 px-3 py-2 font-serif text-xs italic text-ink/90 dark:bg-night-elevated/70 dark:text-night-text/90">
                  “{note.quoteRef}”
                </blockquote>
              )}

              <div className="academic-prose mt-2.5 text-[13.5px] text-ink/90 dark:text-night-text/90">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{note.content}</ReactMarkdown>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-paper-border/70 pt-2.5 dark:border-night-border">
                <div className="flex flex-wrap gap-1">
                  {note.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-paper-warm px-2 py-0.5 text-[10px] text-ink-muted dark:bg-night-elevated dark:text-night-muted"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
                <span className="text-[10px] text-ink-subtle dark:text-night-muted">
                  {new Date(note.updatedAt).toLocaleString('zh-CN')}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
