import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Eye, PenLine, Plus, Save, Tag, Trash2, X } from 'lucide-react';
import { Monograph, ReadingNote } from '../types';

interface NoteDrawerProps {
  monograph: Monograph;
  existingNotes: ReadingNote[];
  initialPreset?: {
    editingNote?: ReadingNote;
    sectionRef?: string;
    quoteRef?: string;
    title?: string;
  };
  onSaveNote: (note: Omit<ReadingNote, 'id' | 'createdAt' | 'updatedAt'>, editingId?: string) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
  onClose: () => void;
}

export const NoteDrawer: React.FC<NoteDrawerProps> = ({
  monograph,
  existingNotes,
  initialPreset,
  onSaveNote,
  onDeleteNote,
  onClose,
}) => {
  const [mode, setMode] = useState<'edit' | 'list'>(
    initialPreset?.editingNote || initialPreset?.quoteRef || initialPreset?.title ? 'edit' : 'edit'
  );
  const [editingId, setEditingId] = useState<string | undefined>(initialPreset?.editingNote?.id);
  const [title, setTitle] = useState(
    initialPreset?.editingNote?.title || initialPreset?.title || ''
  );
  const [content, setContent] = useState(initialPreset?.editingNote?.content || '');
  const [sectionRef, setSectionRef] = useState(
    initialPreset?.editingNote?.sectionRef || initialPreset?.sectionRef || ''
  );
  const [quoteRef, setQuoteRef] = useState(
    initialPreset?.editingNote?.quoteRef || initialPreset?.quoteRef || ''
  );
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(
    initialPreset?.editingNote?.tags || [monograph.discipline]
  );
  const [previewMd, setPreviewMd] = useState(false);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(undefined);
    setTitle('');
    setContent('');
    setSectionRef('');
    setQuoteRef('');
    setTags([monograph.discipline]);
    setPreviewMd(false);
    setMode('edit');
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().replace(/^#/, '');
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
    }
    setTagInput('');
  };

  const handleSave = async () => {
    if (!content.trim() && !quoteRef.trim()) return;
    setSaving(true);
    try {
      await onSaveNote(
        {
          monographId: monograph.id,
          monographTitle: monograph.title,
          monographAuthor: monograph.author,
          discipline: monograph.discipline,
          title: title.trim() || `《${monograph.title}》精读札记`,
          content: content.trim(),
          tags,
          sectionRef: sectionRef.trim() || undefined,
          quoteRef: quoteRef.trim() || undefined,
        },
        editingId
      );
      setMode('list');
      setEditingId(undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center">
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col rounded-t-2xl border border-paper-border bg-paper shadow-2xl dark:border-night-border dark:bg-night sm:rounded-2xl pb-safe">
        {/* 顶栏 */}
        <div className="flex items-center justify-between border-b border-paper-border px-4 py-3 dark:border-night-border">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                mode === 'edit'
                  ? 'bg-cinnabar text-paper'
                  : 'text-ink-muted hover:bg-paper-warm dark:text-night-muted dark:hover:bg-night-elevated'
              }`}
            >
              {editingId ? '编辑笔记' : '写新笔记'}
            </button>
            <button
              type="button"
              onClick={() => setMode('list')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                mode === 'list'
                  ? 'bg-cinnabar text-paper'
                  : 'text-ink-muted hover:bg-paper-warm dark:text-night-muted dark:hover:bg-night-elevated'
              }`}
            >
              本书笔记 ({existingNotes.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-subtle hover:bg-paper-warm dark:hover:bg-night-elevated"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 主体 */}
        <div className="flex-1 overflow-y-auto p-4">
          {mode === 'edit' ? (
            <div className="space-y-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="笔记标题（可选，默认以书名命名）"
                className="w-full rounded-xl border border-paper-border bg-paper-card px-3.5 py-2 text-sm font-semibold text-ink focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
              />

              <input
                type="text"
                value={sectionRef}
                onChange={(e) => setSectionRef(e.target.value)}
                placeholder="关联章节或模块（例如：第一篇 · 第三章 / 深度论文）"
                className="w-full rounded-xl border border-paper-border bg-paper-card px-3.5 py-2 text-xs text-ink focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
              />

              {quoteRef && (
                <div className="relative rounded-xl border-l-2 border-cinnabar bg-paper-warm/80 p-3 pr-8 text-xs dark:bg-night-elevated/70">
                  <p className="font-serif italic text-ink/90 dark:text-night-text/90">
                    “{quoteRef}”
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuoteRef('')}
                    className="absolute right-2 top-2 text-ink-subtle hover:text-ink"
                    title="移除引文"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Markdown 编辑/预览切换 + 一键插入 [[双链]] */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-ink-subtle dark:text-night-muted">
                      Markdown 语法
                    </span>
                    {!previewMd && (
                      <button
                        type="button"
                        onClick={() => setContent((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}[[词条]]`)}
                        className="rounded-md border border-cinnabar/35 bg-cinnabar/10 px-2 py-0.5 text-[10px] font-medium text-cinnabar dark:text-[#E28A77]"
                      >
                        + 插入 [[双链]]
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewMd((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs text-ultramarine dark:text-blue-300"
                  >
                    {previewMd ? <PenLine className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {previewMd ? '返回编辑' : '预览排版'}
                  </button>
                </div>

                {previewMd ? (
                  <div className="academic-prose min-h-[160px] rounded-xl border border-paper-border bg-paper-card p-3.5 text-sm text-ink dark:border-night-border dark:bg-night-surface dark:text-night-text">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {content || '*暂无正文内容*'}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <textarea
                    rows={7}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="写下你的批注、概念辨析、反驳或思想史联想…"
                    className="w-full rounded-xl border border-paper-border bg-paper-card p-3.5 font-serif text-sm leading-relaxed text-ink focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
                  />
                )}
              </div>

              {/* 自定义标签 */}
              <div>
                <div className="mb-1.5 flex flex-wrap gap-1.5">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded-full bg-paper-warm px-2.5 py-0.5 text-xs text-ink-muted dark:bg-night-elevated dark:text-night-muted"
                    >
                      #{t}
                      <button
                        type="button"
                        onClick={() => setTags(tags.filter((x) => x !== t))}
                        className="hover:text-cinnabar"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle" />
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      placeholder="添加自定义标签后按回车…"
                      className="w-full rounded-xl border border-paper-border bg-paper-card py-1.5 pl-8 pr-3 text-xs text-ink focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="rounded-xl border border-paper-border px-3 text-xs text-ink-muted dark:border-night-border"
                  >
                    添加
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <button
                type="button"
                onClick={resetForm}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-cinnabar/50 py-2.5 text-xs font-medium text-cinnabar dark:text-[#D97A66]"
              >
                <Plus className="h-4 w-4" />
                新建一条《{monograph.title}》笔记
              </button>

              {existingNotes.length === 0 ? (
                <p className="py-8 text-center text-xs text-ink-subtle dark:text-night-muted">
                  本书尚无阅读笔记。
                </p>
              ) : (
                existingNotes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-paper-border bg-paper-card p-3.5 dark:border-night-border dark:bg-night-surface"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-serif text-sm font-bold text-ink dark:text-night-text">
                          {n.title}
                        </h4>
                        {n.sectionRef && (
                          <p className="text-[11px] text-cinnabar dark:text-[#D97A66]">
                            {n.sectionRef}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(n.id);
                            setTitle(n.title);
                            setContent(n.content);
                            setSectionRef(n.sectionRef || '');
                            setQuoteRef(n.quoteRef || '');
                            setTags(n.tags);
                            setMode('edit');
                          }}
                          className="rounded p-1 text-ink-subtle hover:text-ink"
                        >
                          <PenLine className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(n.id)}
                          className="rounded p-1 text-ink-subtle hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {n.quoteRef && (
                      <p className="mt-2 border-l-2 border-cinnabar/50 pl-2.5 font-serif text-xs italic text-ink-muted dark:text-night-muted">
                        “{n.quoteRef}”
                      </p>
                    )}
                    <p className="mt-2 line-clamp-4 whitespace-pre-wrap font-serif text-xs leading-relaxed text-ink/90 dark:text-night-text/90">
                      {n.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* 底部保存栏 */}
        {mode === 'edit' && (
          <div className="flex items-center justify-end gap-2 border-t border-paper-border px-4 py-3 dark:border-night-border">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs text-ink-muted hover:bg-paper-warm dark:hover:bg-night-elevated"
            >
              取消
            </button>
            <button
              type="button"
              disabled={saving || (!content.trim() && !quoteRef.trim())}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cinnabar px-5 py-2 text-xs font-medium text-paper disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? '保存中…' : '保存笔记'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
