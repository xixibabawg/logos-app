import React, { useEffect, useMemo, useRef, useState } from 'react';
import ePub, { Book, NavItem, Rendition } from 'epubjs';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Highlighter,
  List,
  NotebookPen,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import {
  BookFile,
  BookHighlight,
  Monograph,
  ReaderPreferences,
  ReaderTheme,
} from '../types';

interface ReaderModalProps {
  monograph: Monograph;
  bookFile: BookFile;
  highlights: BookHighlight[];
  preferences: ReaderPreferences;
  onUpdatePreferences: (prefs: ReaderPreferences) => void;
  onSaveLocation: (location: string, percent?: number) => void;
  onAddHighlight: (h: Omit<BookHighlight, 'id' | 'createdAt'>) => Promise<BookHighlight>;
  onRemoveBookFile: () => Promise<void>;
  onCreateNoteFromSelection: (selectedText: string, chapterLabel?: string) => void;
  onClose: () => void;
}

const THEME_STYLES: Record<
  ReaderTheme,
  { label: string; bg: string; fg: string; containerClass: string }
> = {
  paper: {
    label: '暖纸',
    bg: '#F9F7F2',
    fg: '#1C1B19',
    containerClass: 'bg-[#F9F7F2] text-[#1C1B19]',
  },
  sepia: {
    label: '护眼',
    bg: '#EFE7D6',
    fg: '#342B1E',
    containerClass: 'bg-[#EFE7D6] text-[#342B1E]',
  },
  night: {
    label: '暗黑',
    bg: '#161615',
    fg: '#E2DDD2',
    containerClass: 'bg-[#161615] text-[#E2DDD2]',
  },
};

export const ReaderModal: React.FC<ReaderModalProps> = ({
  monograph,
  bookFile,
  highlights,
  preferences,
  onUpdatePreferences,
  onSaveLocation,
  onAddHighlight,
  onRemoveBookFile,
  onCreateNoteFromSelection,
  onClose,
}) => {
  const viewerRef = useRef<HTMLDivElement>(null);
  const renditionRef = useRef<Rendition | null>(null);
  const bookRef = useRef<Book | null>(null);

  const [toc, setToc] = useState<NavItem[]>([]);
  const [showToc, setShowToc] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [currentChapter, setCurrentChapter] = useState('');
  const [progressPct, setProgressPct] = useState(bookFile.progressPercent || 0);
  const [selectionPopup, setSelectionPopup] = useState<{
    cfiRange: string;
    text: string;
  } | null>(null);

  // PDF Blob URL
  const pdfUrl = useMemo(() => {
    if (bookFile.fileType !== 'pdf') return null;
    const blob = new Blob([bookFile.data], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  }, [bookFile]);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  // 初始化 EPUB 阅读器
  useEffect(() => {
    if (bookFile.fileType !== 'epub' || !viewerRef.current) return;

    const container = viewerRef.current;
    container.innerHTML = '';

    const clonedBuffer = bookFile.data.slice(0);
    const book = ePub(clonedBuffer);
    bookRef.current = book;

    const rendition = book.renderTo(container, {
      width: '100%',
      height: '100%',
      flow: 'paginated',
      spread: 'none',
    });
    renditionRef.current = rendition;

    // 注册主题与排版样式
    const applyTheme = (p: ReaderPreferences) => {
      const style = THEME_STYLES[p.theme];
      rendition.themes.default({
        body: {
          background: `${style.bg} !important`,
          color: `${style.fg} !important`,
          'font-family': '"Noto Serif SC", Georgia, serif !important',
          'font-size': `${p.fontSize}px !important`,
          'line-height': `${p.lineHeight} !important`,
          padding: '12px 16px !important',
        },
        p: {
          'line-height': `${p.lineHeight} !important`,
        },
      });
    };

    applyTheme(preferences);

    book.loaded.navigation.then((nav) => {
      setToc(nav.toc || []);
    });

    book.ready.then(() => {
      return book.locations.generate(1200);
    });

    rendition.display(bookFile.lastLocation || undefined).then(() => {
      // 恢复历史高亮划线
      highlights.forEach((h) => {
        try {
          rendition.annotations.highlight(
            h.cfiRange,
            {},
            undefined,
            'logos-hl',
            { fill: '#D97A66', 'fill-opacity': '0.32' }
          );
        } catch {
          // 忽略失效 CFI
        }
      });
    });

    rendition.on('relocated', (location: { start?: { cfi?: string; href?: string; percentage?: number } }) => {
      const cfi = location?.start?.cfi;
      const pct = Math.round((location?.start?.percentage || 0) * 100);
      setProgressPct(pct);
      if (cfi) {
        onSaveLocation(cfi, pct);
      }
      if (location?.start?.href && book.navigation?.toc) {
        const matched = book.navigation.toc.find((item) =>
          location.start?.href?.includes(item.href.split('#')[0])
        );
        if (matched) setCurrentChapter(matched.label.trim());
      }
    });

    rendition.on('selected', (cfiRange: string, contents: { window: Window }) => {
      const text = contents.window.getSelection()?.toString().trim() || '';
      if (text) {
        setSelectionPopup({ cfiRange, text });
      }
    });

    return () => {
      try {
        rendition.destroy();
        book.destroy();
      } catch {
        // ignore cleanup error
      }
      renditionRef.current = null;
      bookRef.current = null;
    };
  }, [bookFile.monographId, bookFile.addedAt]);

  // 实时响应字号/行距/主题调节
  useEffect(() => {
    const rendition = renditionRef.current;
    if (!rendition) return;
    const style = THEME_STYLES[preferences.theme];
    rendition.themes.default({
      body: {
        background: `${style.bg} !important`,
        color: `${style.fg} !important`,
        'font-family': '"Noto Serif SC", Georgia, serif !important',
        'font-size': `${preferences.fontSize}px !important`,
        'line-height': `${preferences.lineHeight} !important`,
        padding: '12px 16px !important',
      },
      p: {
        'line-height': `${preferences.lineHeight} !important`,
      },
    });
  }, [preferences]);

  const handleHighlightOnly = async () => {
    if (!selectionPopup) return;
    await onAddHighlight({
      monographId: monograph.id,
      cfiRange: selectionPopup.cfiRange,
      text: selectionPopup.text,
      color: 'cinnabar',
      chapterLabel: currentChapter || undefined,
    });
    try {
      renditionRef.current?.annotations.highlight(
        selectionPopup.cfiRange,
        {},
        undefined,
        'logos-hl',
        { fill: '#D97A66', 'fill-opacity': '0.32' }
      );
    } catch {
      // ignore
    }
    setSelectionPopup(null);
  };

  const handleHighlightAndNote = async () => {
    if (!selectionPopup) return;
    const text = selectionPopup.text;
    await handleHighlightOnly();
    onCreateNoteFromSelection(text, currentChapter || `《${monograph.title}》原著摘录`);
  };

  const themeMeta = THEME_STYLES[preferences.theme];

  return (
    <div className={`fixed inset-0 z-40 flex flex-col ${themeMeta.containerClass}`}>
      {/* 顶部工具栏 */}
      <header className="flex items-center justify-between border-b border-current/10 px-3 py-2.5 pt-safe">
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-current/10"
          aria-label="退出阅读器"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1 px-2 text-center">
          <p className="truncate font-serif text-sm font-bold">《{monograph.title}》</p>
          <p className="truncate text-[11px] opacity-65">
            {currentChapter || bookFile.fileName}
            {bookFile.fileType === 'epub' ? ` · ${progressPct}%` : ''}
          </p>
        </div>

        <div className="flex items-center gap-1">
          {bookFile.fileType === 'epub' && (
            <>
              <button
                type="button"
                onClick={() => setShowToc((v) => !v)}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-current/10"
                title="目录导航"
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowSettings((v) => !v)}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-current/10"
                title="排版与主题设置"
              >
                <Settings className="h-4 w-4" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={async () => {
              if (window.confirm('确定解除当前原著文件绑定吗？')) {
                await onRemoveBookFile();
                onClose();
              }
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full opacity-70 hover:bg-red-500/15 hover:text-red-600"
            title="解除原著文件绑定"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* 阅读主体区域 */}
      <div className="relative flex-1 overflow-hidden">
        {bookFile.fileType === 'epub' ? (
          <div ref={viewerRef} className="h-full w-full" />
        ) : (
          <div className="flex h-full w-full flex-col">
            {pdfUrl && (
              <iframe
                src={pdfUrl}
                title={bookFile.fileName}
                className="h-full w-full border-0 bg-white"
              />
            )}
          </div>
        )}

        {/* 文本选择浮层菜单 */}
        {selectionPopup && (
          <div className="absolute bottom-5 left-1/2 z-30 w-[92%] max-w-md -translate-x-1/2 rounded-2xl border border-paper-border bg-ink p-3.5 text-paper shadow-2xl">
            <div className="mb-2 flex items-start justify-between gap-2">
              <p className="line-clamp-2 font-serif text-xs leading-relaxed opacity-85">
                “{selectionPopup.text}”
              </p>
              <button
                type="button"
                onClick={() => setSelectionPopup(null)}
                className="rounded p-0.5 opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleHighlightOnly}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/15 py-2 text-xs font-medium hover:bg-white/25"
              >
                <Highlighter className="h-3.5 w-3.5 text-amber-300" />
                高亮划线
              </button>
              <button
                type="button"
                onClick={handleHighlightAndNote}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cinnabar py-2 text-xs font-medium text-paper"
              >
                <NotebookPen className="h-3.5 w-3.5" />
                摘录并写笔记
              </button>
            </div>
          </div>
        )}

        {/* 目录抽屉 */}
        {showToc && (
          <div className="absolute inset-y-0 left-0 z-30 flex w-72 max-w-[82vw] flex-col border-r border-paper-border bg-paper text-ink shadow-2xl dark:border-night-border dark:bg-night dark:text-night-text">
            <div className="flex items-center justify-between border-b border-paper-border px-4 py-3 dark:border-night-border">
              <span className="font-serif text-sm font-bold">原著目录</span>
              <button type="button" onClick={() => setShowToc(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {toc.length === 0 ? (
                <p className="p-3 text-xs text-ink-subtle">该 EPUB 未包含结构化目录。</p>
              ) : (
                toc.map((item) => (
                  <button
                    key={item.id || item.href}
                    type="button"
                    onClick={() => {
                      renditionRef.current?.display(item.href);
                      setShowToc(false);
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left font-serif text-xs hover:bg-paper-warm dark:hover:bg-night-elevated"
                  >
                    {item.label}
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* 排版设置面板 */}
        {showSettings && (
          <div className="absolute right-3 top-3 z-30 w-72 rounded-2xl border border-paper-border bg-paper p-4 text-ink shadow-2xl dark:border-night-border dark:bg-night dark:text-night-text">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold">阅读排版设置</span>
              <button type="button" onClick={() => setShowSettings(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <div className="mb-1 flex justify-between">
                  <span>字号</span>
                  <span>{preferences.fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={26}
                  step={1}
                  value={preferences.fontSize}
                  onChange={(e) =>
                    onUpdatePreferences({ ...preferences, fontSize: Number(e.target.value) })
                  }
                  className="w-full accent-cinnabar"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between">
                  <span>行距</span>
                  <span>{preferences.lineHeight.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={1.4}
                  max={2.2}
                  step={0.1}
                  value={preferences.lineHeight}
                  onChange={(e) =>
                    onUpdatePreferences({ ...preferences, lineHeight: Number(e.target.value) })
                  }
                  className="w-full accent-cinnabar"
                />
              </div>

              <div>
                <span className="mb-1.5 block">纸张主题</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['paper', 'sepia', 'night'] as ReaderTheme[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onUpdatePreferences({ ...preferences, theme: t })}
                      className={`rounded-lg border py-1.5 text-xs font-medium ${
                        preferences.theme === t
                          ? 'border-cinnabar bg-cinnabar/10 text-cinnabar'
                          : 'border-paper-border dark:border-night-border'
                      }`}
                    >
                      {THEME_STYLES[t].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 底部翻页栏（EPUB） */}
      {bookFile.fileType === 'epub' && (
        <footer className="flex items-center justify-between border-t border-current/10 px-4 py-2 pb-safe">
          <button
            type="button"
            onClick={() => renditionRef.current?.prev()}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium hover:bg-current/10"
          >
            <ChevronLeft className="h-4 w-4" />
            上一页
          </button>
          <span className="text-[11px] opacity-60">长按或拖动选中文字即可划线/记笔记</span>
          <button
            type="button"
            onClick={() => renditionRef.current?.next()}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium hover:bg-current/10"
          >
            下一页
            <ChevronRight className="h-4 w-4" />
          </button>
        </footer>
      )}
    </div>
  );
};
