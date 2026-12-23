import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  AIConfig,
  BookFile,
  BookHighlight,
  BookSourceMirror,
  CanonEntry,
  ChatMessage,
  ClassicQuote,
  DeepDiveModuleKey,
  KnowledgeConnection,
  Monograph,
  PipelineProgress,
  QuizCard,
  ReaderPreferences,
  ReadingNote,
  RecallToolTab,
  TabKey,
} from './types';
import {
  deepenChaptersWithAI,
  expandEssayTo5000PlusWithAI,
  expandQuotesWithAI,
  generateRandomHistoryMonograph,
} from './services/aiPipeline';
import { getTodayDateStr } from './services/dailyScheduler';
import { buildLibraryEntityIndex } from './services/knowledgeGraph';
import { indexUploadedBookFile } from './services/bookIndexer';
import {
  DEFAULT_AI_CONFIG,
  DEFAULT_READER_PREFS,
  DEFAULT_SOURCE_MIRRORS,
  db,
  getSetting,
  initializeDatabase,
  setSetting,
} from './db/database';
import { calculateReadingProgress } from './utils/format';
import { BottomNav } from './components/BottomNav';
import { DailyDispatch } from './components/DailyDispatch';
import { LibraryView } from './components/LibraryView';
import { MonographDeepDive } from './components/MonographDeepDive';
import { ReaderModal } from './components/ReaderModal';
import { SourceBridgeModal } from './components/SourceBridgeModal';
import { NoteDrawer } from './components/NoteDrawer';
import { NotesLibrary } from './components/NotesLibrary';
import { GenerateModal } from './components/GenerateModal';
import { QuoteCardModal } from './components/QuoteCardModal';
import { SettingsView } from './components/SettingsView';
import { RecallWorkspaceModal } from './components/recall/RecallWorkspaceModal';
import { SymposiumModal } from './components/SymposiumModal';
import { GlobalReviewModal } from './components/GlobalReviewModal';

export function App() {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('daily');
  const [isDark, setIsDark] = useState(false);

  const [monographs, setMonographs] = useState<Monograph[]>([]);
  const [notes, setNotes] = useState<ReadingNote[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [savedConnections, setSavedConnections] = useState<KnowledgeConnection[]>([]);
  const [quizCards, setQuizCards] = useState<QuizCard[]>([]);
  const [aiConfig, setAiConfig] = useState<AIConfig>(DEFAULT_AI_CONFIG);
  const [mirrors, setMirrors] = useState<BookSourceMirror[]>(DEFAULT_SOURCE_MIRRORS);
  const [readerPrefs, setReaderPrefs] = useState<ReaderPreferences>(DEFAULT_READER_PREFS);

  // 当前打开的详情页与浮层状态
  const [activeMonographId, setActiveMonographId] = useState<string | null>(null);
  const [activeBookFile, setActiveBookFile] = useState<BookFile | null>(null);
  const [activeBookExcerpts, setActiveBookExcerpts] = useState<string[]>([]);
  const [activeHighlights, setActiveHighlights] = useState<BookHighlight[]>([]);
  const [showReader, setShowReader] = useState(false);
  const [showSourceBridge, setShowSourceBridge] = useState(false);

  const [noteDrawerState, setNoteDrawerState] = useState<{
    open: boolean;
    monograph: Monograph | null;
    preset?: {
      editingNote?: ReadingNote;
      sectionRef?: string;
      quoteRef?: string;
      title?: string;
    };
  }>({ open: false, monograph: null });

  const [generateState, setGenerateState] = useState<{
    open: boolean;
    preset?: Partial<CanonEntry>;
    initialMode?: 'specific' | 'random';
  }>({ open: false });

  const [autoDispatchProgress, setAutoDispatchProgress] = useState<PipelineProgress | null>(null);
  const autoDispatchTriggeredRef = useRef(false);

  const [quoteCardState, setQuoteCardState] = useState<{
    monograph: Monograph;
    quote: ClassicQuote;
  } | null>(null);

  const [recallToolState, setRecallToolState] = useState<{
    open: boolean;
    tab: RecallToolTab;
  }>({ open: false, tab: 'connections' });

  const [showSymposium, setShowSymposium] = useState(false);
  const [showGlobalReview, setShowGlobalReview] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const lastBackPressRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const reloadAll = useCallback(async () => {
    const [mList, nList, cList, connList, qList, cfg, mir, rPrefs, savedTheme] = await Promise.all([
      db.monographs.toArray(),
      db.notes.toArray(),
      db.chatMessages.toArray(),
      db.connections.toArray(),
      db.quizCards.toArray(),
      getSetting<AIConfig>('aiConfig', DEFAULT_AI_CONFIG),
      getSetting<BookSourceMirror[]>('sourceMirrors', DEFAULT_SOURCE_MIRRORS),
      getSetting<ReaderPreferences>('readerPrefs', DEFAULT_READER_PREFS),
      getSetting<string>('theme', 'light'),
    ]);
    setMonographs(mList);
    setNotes(nList);
    setChatMessages(cList.sort((a, b) => a.createdAt - b.createdAt));
    setSavedConnections(connList);
    setQuizCards(qList);
    setAiConfig(cfg);
    setMirrors(mir);
    setReaderPrefs(rPrefs);
    setIsDark(savedTheme === 'dark');
  }, []);

  useEffect(() => {
    initializeDatabase().then(async () => {
      await reloadAll();
      setReady(true);
    });
  }, [reloadAll]);

  // 每天首次打开应用时，若已配置 API Key 且开启自动推送，自动从浩瀚学术史随机遴选并生成今日精读
  useEffect(() => {
    if (!ready || autoDispatchTriggeredRef.current) return;
    if (!aiConfig.apiKey.trim() || aiConfig.autoDailyDispatch === false) return;

    const today = getTodayDateStr();
    const hasTodayGenerated = monographs.some(
      (m) => !m.isSeed && m.dispatchDate === today
    );
    if (hasTodayGenerated) return;

    autoDispatchTriggeredRef.current = true;
    (async () => {
      const lastDate = await getSetting<string>('lastAutoDispatchDate', '');
      if (lastDate === today) return;
      await setSetting('lastAutoDispatchDate', today);
      try {
        const existingTitles = monographs.map((m) => m.title);
        const { monograph } = await generateRandomHistoryMonograph(
          aiConfig,
          existingTitles,
          (p) => setAutoDispatchProgress(p)
        );
        await db.monographs.put(monograph);
        setMonographs((prev) => [monograph, ...prev]);
        showToast(`今日学术史随机推送已送达：《${monograph.title}》`);
      } catch (err) {
        // 失败时清除日期锁，允许下次重试
        await setSetting('lastAutoDispatchDate', '');
        showToast(
          `今日自动推送未完成：${err instanceof Error ? err.message : '请检查网络或 API 配置'}`
        );
      } finally {
        setAutoDispatchProgress(null);
      }
    })();
  }, [ready, aiConfig, monographs, showToast]);

  // 同步 HTML dark class 与安卓原生状态栏
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {});
      StatusBar.setBackgroundColor({ color: isDark ? '#161615' : '#F9F7F2' }).catch(() => {});
    }
  }, [isDark]);

  // 安卓物理/手势返回键分级拦截：关闭抽屉/弹窗 -> 退出阅读器 -> 退出详情页 -> 回到首页 -> 双击退出应用
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let listenerHandle: { remove: () => Promise<void> } | null = null;

    CapacitorApp.addListener('backButton', () => {
      if (showGlobalReview) {
        setShowGlobalReview(false);
        return;
      }
      if (showSymposium) {
        setShowSymposium(false);
        return;
      }
      if (quoteCardState) {
        setQuoteCardState(null);
        return;
      }
      if (recallToolState.open) {
        setRecallToolState({ open: false, tab: 'connections' });
        return;
      }
      if (generateState.open) {
        setGenerateState({ open: false });
        return;
      }
      if (noteDrawerState.open) {
        setNoteDrawerState({ open: false, monograph: null });
        return;
      }
      if (showSourceBridge) {
        setShowSourceBridge(false);
        return;
      }
      if (showReader) {
        setShowReader(false);
        return;
      }
      if (activeMonographId) {
        setActiveMonographId(null);
        return;
      }
      if (activeTab !== 'daily') {
        setActiveTab('daily');
        return;
      }
      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        CapacitorApp.exitApp();
      } else {
        lastBackPressRef.current = now;
        showToast('再按一次返回键退出「格致 · Logos」');
      }
    }).then((h) => {
      listenerHandle = h;
    });

    return () => {
      listenerHandle?.remove();
    };
  }, [
    showGlobalReview,
    showSymposium,
    quoteCardState,
    recallToolState.open,
    generateState.open,
    noteDrawerState.open,
    showSourceBridge,
    showReader,
    activeMonographId,
    activeTab,
    showToast,
  ]);

  const activeMonograph = useMemo(
    () => monographs.find((m) => m.id === activeMonographId) || null,
    [monographs, activeMonographId]
  );

  // 切换著作时同步加载该书原著索引节选（供聊天/测验 RAG 使用）
  useEffect(() => {
    if (!activeMonographId) {
      setActiveBookExcerpts([]);
      return;
    }
    db.bookFiles.get(activeMonographId).then((bf) => {
      setActiveBookExcerpts(bf?.sampleExcerpts || []);
    });
  }, [activeMonographId]);

  const notesCountByBook = useMemo(() => {
    const map: Record<string, number> = {};
    notes.forEach((n) => {
      map[n.monographId] = (map[n.monographId] || 0) + 1;
    });
    return map;
  }, [notes]);

  const entityIndex = useMemo(
    () => buildLibraryEntityIndex(monographs, notes, savedConnections),
    [monographs, notes, savedConnections]
  );

  const activeBookQuizzes = useMemo(
    () => (activeMonograph ? quizCards.filter((q) => q.monographId === activeMonograph.id) : []),
    [quizCards, activeMonograph]
  );

  const activeBookDueQuizCount = useMemo(() => {
    const now = Date.now();
    return activeBookQuizzes.filter((q) => q.nextReviewAt <= now).length;
  }, [activeBookQuizzes]);

  const globalDueQuizCards = useMemo(() => {
    const now = Date.now();
    return quizCards.filter((q) => q.nextReviewAt <= now);
  }, [quizCards]);

  const globalMasteredQuizCount = useMemo(
    () => quizCards.filter((q) => q.repetitions >= 2).length,
    [quizCards]
  );

  const handleToggleTheme = async () => {
    const next = !isDark;
    setIsDark(next);
    await setSetting('theme', next ? 'dark' : 'light');
  };

  const handleMarkModuleRead = async (moduleKey: DeepDiveModuleKey) => {
    if (!activeMonograph) return;
    if (activeMonograph.readModules.includes(moduleKey)) return;
    const readModules = [...activeMonograph.readModules, moduleKey];
    const readingProgress = calculateReadingProgress(readModules);
    await db.monographs.update(activeMonograph.id, { readModules, readingProgress });
    setMonographs((prev) =>
      prev.map((m) =>
        m.id === activeMonograph.id ? { ...m, readModules, readingProgress } : m
      )
    );
  };

  const handleOpenOriginalText = async () => {
    if (!activeMonograph) return;
    const file = await db.bookFiles.get(activeMonograph.id);
    if (file) {
      const hls = await db.highlights
        .where('monographId')
        .equals(activeMonograph.id)
        .toArray();
      setActiveBookFile(file);
      setActiveHighlights(hls);
      setShowReader(true);
    } else {
      setShowSourceBridge(true);
    }
  };

  const runFullTextIndexForBook = useCallback(
    async (monograph: Monograph, fileRecord: BookFile) => {
      showToast(`正在深度扫描《${monograph.title}》原著全文，挖掘人物与引书…`);
      try {
        const res = await indexUploadedBookFile(
          monograph.id,
          monograph.title,
          fileRecord.fileType,
          fileRecord.data
        );

        // 替换该书旧的 fulltext 连接，保留 ai / note 连接
        await db.transaction('rw', db.connections, db.bookFiles, async () => {
          const oldFt = await db.connections
            .where('monographId')
            .equals(monograph.id)
            .filter((c) => c.source === 'fulltext')
            .primaryKeys();
          if (oldFt.length > 0) {
            await db.connections.bulkDelete(oldFt as string[]);
          }
          if (res.connections.length > 0) {
            await db.connections.bulkPut(res.connections);
          }
          await db.bookFiles.update(monograph.id, {
            indexedAt: Date.now(),
            indexedChars: res.totalCharsScanned,
            sampleExcerpts: res.sampleExcerpts,
          });
        });

        setSavedConnections((prev) => [
          ...prev.filter((c) => !(c.monographId === monograph.id && c.source === 'fulltext')),
          ...res.connections,
        ]);
        setActiveBookExcerpts(res.sampleExcerpts);

        if (res.connections.length > 0) {
          showToast(
            `原著全文索引完成：已挖掘 ${res.personsFoundCount} 位学者与 ${res.booksFoundCount} 部引书，已同步至连接、图谱、聊天与测验！`
          );
        } else {
          showToast(
            fileRecord.fileType === 'pdf'
              ? 'PDF 已绑定（若为扫描/压缩版 PDF，建议使用 EPUB 原著或在连接页点「AI 挖掘」）'
              : '原著全文扫描完成'
          );
        }
      } catch {
        showToast('原著已导入阅读器，全文索引跳过');
      }
    },
    [showToast]
  );

  const handleImportLocalFile = async (file: File) => {
    if (!activeMonograph) return;

    // 兼容 Android WebView + Google Drive content:// 虚拟流的双重读取
    const readBuffer = async (f: File): Promise<ArrayBuffer> => {
      try {
        const buf = await f.arrayBuffer();
        if (buf && buf.byteLength > 0) return buf;
      } catch {
        // 回退至 FileReader
      }
      return new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (reader.result instanceof ArrayBuffer && reader.result.byteLength > 0) {
            resolve(reader.result);
          } else {
            reject(
              new Error(
                '读取到的文件内容为空。如果该文件位于 Google 云端硬盘，请先在云端硬盘中将其下载到手机本地后再导入。'
              )
            );
          }
        };
        reader.onerror = () =>
          reject(
            new Error(
              '无法从云端读取该文件，请检查网络或先将电子书下载至手机本地「下载」目录后再导入。'
            )
          );
        reader.readAsArrayBuffer(f);
      });
    };

    const buffer = await readBuffer(file);
    const header = new Uint8Array(buffer.slice(0, 4));
    const isPdfMagic =
      header[0] === 0x25 && header[1] === 0x50 && header[2] === 0x44 && header[3] === 0x46; // %PDF
    const isZipMagic = header[0] === 0x50 && header[1] === 0x4b; // PK (EPUB 容器)

    const lowerName = (file.name || '').toLowerCase();
    const mime = (file.type || '').toLowerCase();

    let fileType: 'epub' | 'pdf' | null = null;
    if (isPdfMagic || lowerName.endsWith('.pdf') || mime.includes('pdf')) {
      fileType = 'pdf';
    } else if (isZipMagic || lowerName.endsWith('.epub') || mime.includes('epub')) {
      fileType = 'epub';
    }

    if (!fileType) {
      throw new Error(
        `暂不支持该文件格式（${file.name || '未知文件'}），请选择有效的 EPUB 或 PDF 电子书。`
      );
    }

    const displayName =
      file.name && (lowerName.endsWith('.epub') || lowerName.endsWith('.pdf'))
        ? file.name
        : `${file.name || activeMonograph.title}.${fileType}`;

    const record: BookFile = {
      monographId: activeMonograph.id,
      fileName: displayName,
      fileType,
      data: buffer,
      fileSize: buffer.byteLength,
      addedAt: Date.now(),
      progressPercent: 0,
    };
    await db.bookFiles.put(record);
    await db.monographs.update(activeMonograph.id, { hasLocalBook: true });
    setMonographs((prev) =>
      prev.map((m) => (m.id === activeMonograph.id ? { ...m, hasLocalBook: true } : m))
    );
    setActiveBookFile(record);
    setActiveHighlights([]);
    setShowSourceBridge(false);
    setShowReader(true);
    showToast(`已成功导入并绑定 ${displayName}`);
    // 异步在后台深度索引原著全文，不阻塞打开阅读器
    runFullTextIndexForBook(activeMonograph, record);
  };

  const handleSaveNote = async (
    payload: Omit<ReadingNote, 'id' | 'createdAt' | 'updatedAt'>,
    editingId?: string
  ) => {
    const now = Date.now();
    if (editingId) {
      await db.notes.update(editingId, { ...payload, updatedAt: now });
      setNotes((prev) =>
        prev.map((n) => (n.id === editingId ? { ...n, ...payload, updatedAt: now } : n))
      );
      showToast('笔记已更新');
    } else {
      const newNote: ReadingNote = {
        ...payload,
        id: `note-${now}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: now,
        updatedAt: now,
      };
      await db.notes.put(newNote);
      setNotes((prev) => [newNote, ...prev]);
      showToast('笔记已保存至本地笔记库');
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    await db.notes.delete(noteId);
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    showToast('笔记已删除');
  };

  const handleDeleteMonograph = async (id: string) => {
    await db.transaction('rw', db.monographs, db.bookFiles, db.highlights, async () => {
      await db.monographs.delete(id);
      await db.bookFiles.delete(id);
      await db.highlights.where('monographId').equals(id).delete();
    });
    setMonographs((prev) => prev.filter((m) => m.id !== id));
    showToast('已从书库移除');
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper text-ink dark:bg-night dark:text-night-text">
        <span className="font-serif text-3xl font-bold tracking-[0.2em]">格致</span>
        <span className="mt-1 font-display text-sm italic text-cinnabar">Logos · 正在载入学术书库</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink transition-colors dark:bg-night dark:text-night-text">
      {/* 详情页视图优先渲染 */}
      {activeMonograph ? (
        <MonographDeepDive
          monograph={activeMonograph}
          bookNotesCount={notesCountByBook[activeMonograph.id] || 0}
          connectionsCount={(entityIndex.byMonograph[activeMonograph.id] || []).length}
          dueQuizCount={activeBookDueQuizCount}
          onBack={() => setActiveMonographId(null)}
          onMarkModuleRead={handleMarkModuleRead}
          onOpenOriginalText={handleOpenOriginalText}
          onOpenRecallTool={(tab) => setRecallToolState({ open: true, tab })}
          onOpenNoteDrawer={(preset) =>
            setNoteDrawerState({ open: true, monograph: activeMonograph, preset })
          }
          onOpenQuoteCard={(quote) =>
            setQuoteCardState({ monograph: activeMonograph, quote })
          }
          onDeepenChapters={async () => {
            if (!aiConfig.apiKey.trim()) {
              showToast('请先在「设置 / AI 引擎」填写 API Key');
              return;
            }
            try {
              const expanded = await deepenChaptersWithAI(
                aiConfig,
                activeMonograph,
                activeBookExcerpts
              );
              await db.monographs.update(activeMonograph.id, { chapters: expanded });
              setMonographs((prev) =>
                prev.map((m) =>
                  m.id === activeMonograph.id ? { ...m, chapters: expanded } : m
                )
              );
              showToast(`已将《${activeMonograph.title}》逐章精要深度扩写为 ${expanded.length} 节细读`);
            } catch (err) {
              showToast(err instanceof Error ? err.message : '逐章深度扩写失败');
            }
          }}
          onExpandQuotes={async () => {
            if (!aiConfig.apiKey.trim()) {
              showToast('请先在「设置 / AI 引擎」填写 API Key');
              return;
            }
            try {
              const added = await expandQuotesWithAI(
                aiConfig,
                activeMonograph,
                activeBookExcerpts
              );
              const merged = [...activeMonograph.quotes, ...added];
              await db.monographs.update(activeMonograph.id, { quotes: merged });
              setMonographs((prev) =>
                prev.map((m) =>
                  m.id === activeMonograph.id ? { ...m, quotes: merged } : m
                )
              );
              showToast(`已为《${activeMonograph.title}》新增 ${added.length} 条带深度笺注的原典金句`);
            } catch (err) {
              showToast(err instanceof Error ? err.message : '金句增补失败');
            }
          }}
          onExpandEssay={async () => {
            if (!aiConfig.apiKey.trim()) {
              showToast('请先在「设置 / AI 引擎」填写 API Key');
              return;
            }
            try {
              const expandedBody = await expandEssayTo5000PlusWithAI(
                aiConfig,
                activeMonograph,
                activeBookExcerpts
              );
              const updatedEssay = { ...activeMonograph.essay, bodyMarkdown: expandedBody };
              await db.monographs.update(activeMonograph.id, { essay: updatedEssay });
              setMonographs((prev) =>
                prev.map((m) =>
                  m.id === activeMonograph.id ? { ...m, essay: updatedEssay } : m
                )
              );
              const totalLen = expandedBody.replace(/\s+/g, '').length;
              showToast(`深度论文已续写完成，当前全文共 ${totalLen.toLocaleString()} 字！`);
            } catch (err) {
              showToast(err instanceof Error ? err.message : '论文续写失败');
            }
          }}
        />
      ) : (
        <div className="pt-safe bottom-nav-offset">
          {activeTab === 'daily' && (
            <DailyDispatch
              monographs={monographs}
              notesCountByBook={notesCountByBook}
              totalNotesCount={notes.length}
              globalDueQuizCount={globalDueQuizCards.length}
              masteredQuizCount={globalMasteredQuizCount}
              isDark={isDark}
              autoDispatchProgress={autoDispatchProgress}
              onToggleTheme={handleToggleTheme}
              onSelectMonograph={(m) => setActiveMonographId(m.id)}
              onOpenGenerate={(preset, initialMode) =>
                setGenerateState({ open: true, preset, initialMode })
              }
              onOpenSymposium={() => setShowSymposium(true)}
              onOpenGlobalReview={() => {
                if (globalDueQuizCards.length === 0) {
                  showToast('今日全部待复习卡片均已完成！可进入著作内继续 AI 出题');
                } else {
                  setShowGlobalReview(true);
                }
              }}
            />
          )}

          {activeTab === 'library' && (
            <LibraryView
              monographs={monographs}
              onSelectMonograph={(m) => setActiveMonographId(m.id)}
              onDeleteMonograph={handleDeleteMonograph}
              onOpenGenerate={(preset) => setGenerateState({ open: true, preset })}
            />
          )}

          {activeTab === 'notes' && (
            <NotesLibrary
              notes={notes}
              monographs={monographs}
              onEditNote={(note) => {
                const targetBook = monographs.find((m) => m.id === note.monographId);
                if (targetBook) {
                  setNoteDrawerState({
                    open: true,
                    monograph: targetBook,
                    preset: { editingNote: note },
                  });
                }
              }}
              onDeleteNote={handleDeleteNote}
              onJumpToMonograph={(mid) => setActiveMonographId(mid)}
              onToast={showToast}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              aiConfig={aiConfig}
              mirrors={mirrors}
              isDark={isDark}
              onSaveAIConfig={async (cfg) => {
                setAiConfig(cfg);
                await setSetting('aiConfig', cfg);
              }}
              onSaveMirrors={async (next) => {
                setMirrors(next);
                await setSetting('sourceMirrors', next);
              }}
              onToggleTheme={handleToggleTheme}
              onDataRestored={reloadAll}
              onToast={showToast}
            />
          )}

          <BottomNav
            activeTab={activeTab}
            onChange={setActiveTab}
            notesCount={notes.length}
          />
        </div>
      )}

      {/* 原著获取中心 */}
      {showSourceBridge && activeMonograph && (
        <SourceBridgeModal
          monograph={activeMonograph}
          mirrors={mirrors}
          onClose={() => setShowSourceBridge(false)}
          onImportLocalFile={handleImportLocalFile}
          onGoSettings={() => {
            setActiveMonographId(null);
            setActiveTab('settings');
          }}
        />
      )}

      {/* 内置电子书阅读器 */}
      {showReader && activeMonograph && activeBookFile && (
        <ReaderModal
          monograph={activeMonograph}
          bookFile={activeBookFile}
          highlights={activeHighlights}
          preferences={readerPrefs}
          onUpdatePreferences={async (prefs) => {
            setReaderPrefs(prefs);
            await setSetting('readerPrefs', prefs);
          }}
          onSaveLocation={async (lastLocation, progressPercent) => {
            await db.bookFiles.update(activeBookFile.monographId, {
              lastLocation,
              progressPercent,
            });
          }}
          onAddHighlight={async (h) => {
            const newH: BookHighlight = {
              ...h,
              id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              createdAt: Date.now(),
            };
            await db.highlights.put(newH);
            setActiveHighlights((prev) => [...prev, newH]);
            showToast('已添加原著高亮划线');
            return newH;
          }}
          onRemoveBookFile={async () => {
            await db.bookFiles.delete(activeMonograph.id);
            await db.monographs.update(activeMonograph.id, { hasLocalBook: false });
            setMonographs((prev) =>
              prev.map((m) =>
                m.id === activeMonograph.id ? { ...m, hasLocalBook: false } : m
              )
            );
            setActiveBookFile(null);
            showToast('已解除本地原著绑定');
          }}
          onCreateNoteFromSelection={(selectedText, chapterLabel) => {
            setNoteDrawerState({
              open: true,
              monograph: activeMonograph,
              preset: {
                sectionRef: chapterLabel,
                quoteRef: selectedText,
                title: `原著摘录 · ${activeMonograph.title}`,
              },
            });
          }}
          onClose={() => setShowReader(false)}
        />
      )}

      {/* 沉浸式笔记抽屉 */}
      {noteDrawerState.open && noteDrawerState.monograph && (
        <NoteDrawer
          monograph={noteDrawerState.monograph}
          existingNotes={notes.filter(
            (n) => n.monographId === noteDrawerState.monograph?.id
          )}
          initialPreset={noteDrawerState.preset}
          onSaveNote={handleSaveNote}
          onDeleteNote={handleDeleteNote}
          onClose={() => setNoteDrawerState({ open: false, monograph: null })}
        />
      )}

      {/* AI 生成新书面板 */}
      {generateState.open && (
        <GenerateModal
          aiConfig={aiConfig}
          existingTitles={monographs.map((m) => m.title)}
          preset={generateState.preset}
          initialMode={generateState.initialMode}
          onClose={() => setGenerateState({ open: false })}
          onSuccess={async (newMono) => {
            await db.monographs.put(newMono);
            setMonographs((prev) => [newMono, ...prev]);
            setGenerateState({ open: false });
            setActiveMonographId(newMono.id);
            showToast(`《${newMono.title}》精读档案已生成并入库`);
          }}
          onGoSettings={() => {
            setActiveMonographId(null);
            setActiveTab('settings');
          }}
        />
      )}

      {/* 金句卡片弹窗 */}
      {quoteCardState && (
        <QuoteCardModal
          monograph={quoteCardState.monograph}
          quote={quoteCardState.quote}
          onClose={() => setQuoteCardState(null)}
          onSaveToNote={(quote) => {
            setNoteDrawerState({
              open: true,
              monograph: quoteCardState.monograph,
              preset: {
                sectionRef: quote.chapter,
                quoteRef: quote.text,
                title: `金句随感 · ${quote.chapter}`,
              },
            });
          }}
        />
      )}

      {/* Recall 级知识研学工作台：聊天 / 连接 / 测验 / 图谱 */}
      {recallToolState.open && activeMonograph && (
        <RecallWorkspaceModal
          initialTab={recallToolState.tab}
          monograph={activeMonograph}
          allMonographs={monographs}
          aiConfig={aiConfig}
          chatMessages={chatMessages.filter((m) => m.monographId === activeMonograph.id)}
          bookEntities={entityIndex.byMonograph[activeMonograph.id] || []}
          allEntities={entityIndex.allEntities}
          allNotes={notes}
          quizCards={activeBookQuizzes}
          hasLocalBook={Boolean(activeMonograph.hasLocalBook)}
          fullTextContext={{
            excerpts: activeBookExcerpts,
            topEntities: (entityIndex.byMonograph[activeMonograph.id] || [])
              .slice(0, 35)
              .map((e) => (e.kind === 'book' ? `《${e.label}》` : e.label)),
          }}
          onReindexLocalBook={async () => {
            const bf = await db.bookFiles.get(activeMonograph.id);
            if (!bf) {
              showToast('未找到本地原著文件，请先点击「阅读原著」导入');
              return;
            }
            await runFullTextIndexForBook(activeMonograph, bf);
          }}
          onSaveChatMessage={async (msg) => {
            await db.chatMessages.put(msg);
            setChatMessages((prev) => [...prev, msg]);
          }}
          onClearChatHistory={async () => {
            await db.chatMessages.where('monographId').equals(activeMonograph.id).delete();
            setChatMessages((prev) =>
              prev.filter((m) => m.monographId !== activeMonograph.id)
            );
            showToast('已清空本书对话历史');
          }}
          onSaveReplyToNote={(content) => {
            setRecallToolState({ open: false, tab: 'chat' });
            setNoteDrawerState({
              open: true,
              monograph: activeMonograph,
              preset: {
                sectionRef: 'AI 学术对话摘录',
                title: `研读对话 · 《${activeMonograph.title}》`,
                quoteRef: content.slice(0, 120) + (content.length > 120 ? '…' : ''),
              },
            });
          }}
          onSaveFeynmanToNote={async (title, content) => {
            await handleSaveNote({
              monographId: activeMonograph.id,
              monographTitle: activeMonograph.title,
              monographAuthor: activeMonograph.author,
              discipline: activeMonograph.discipline,
              title,
              content,
              tags: [activeMonograph.discipline, '费曼答辩'],
              sectionRef: '费曼答辩评审',
            });
          }}
          onAddConnections={async (conns) => {
            await db.connections.bulkPut(conns);
            setSavedConnections((prev) => [...prev, ...conns]);
          }}
          onUpdateQuizCard={async (card) => {
            await db.quizCards.put(card);
            setQuizCards((prev) => prev.map((q) => (q.id === card.id ? card : q)));
          }}
          onAddQuizCards={async (cards) => {
            await db.quizCards.bulkPut(cards);
            setQuizCards((prev) => [...prev, ...cards]);
          }}
          onJumpToMonograph={(mid) => setActiveMonographId(mid)}
          onOpenNote={(note) => {
            const targetBook =
              monographs.find((m) => m.id === note.monographId) || activeMonograph;
            setNoteDrawerState({
              open: true,
              monograph: targetBook,
              preset: { editingNote: note },
            });
          }}
          onCreateNoteForEntity={(entityLabel) => {
            setNoteDrawerState({
              open: true,
              monograph: activeMonograph,
              preset: {
                sectionRef: `图谱词条 · [[${entityLabel}]]`,
                title: `关于「${entityLabel}」的思考`,
              },
            });
          }}
          onGenerateBook={(bookTitle) =>
            setGenerateState({ open: true, preset: { title: bookTitle }, initialMode: 'specific' })
          }
          onGoSettings={() => {
            setActiveMonographId(null);
            setActiveTab('settings');
          }}
          onToast={showToast}
          onClose={() => setRecallToolState({ open: false, tab: 'connections' })}
        />
      )}

      {/* 跨时空思想史圆桌 */}
      {showSymposium && (
        <SymposiumModal
          monographs={monographs}
          aiConfig={aiConfig}
          onSaveSymposiumToNote={async (hostBook, title, content) => {
            await handleSaveNote({
              monographId: hostBook.id,
              monographTitle: hostBook.title,
              monographAuthor: hostBook.author,
              discipline: hostBook.discipline,
              title,
              content,
              tags: [hostBook.discipline, '思想史圆桌'],
              sectionRef: '跨时空思想史圆桌',
            });
          }}
          onGoSettings={() => {
            setActiveMonographId(null);
            setActiveTab('settings');
          }}
          onClose={() => setShowSymposium(false)}
        />
      )}

      {/* 全局今日遗忘曲线复习中枢 */}
      {showGlobalReview && (
        <GlobalReviewModal
          dueCards={globalDueQuizCards}
          monographs={monographs}
          onUpdateCard={async (card) => {
            await db.quizCards.put(card);
            setQuizCards((prev) => prev.map((q) => (q.id === card.id ? card : q)));
          }}
          onClose={() => setShowGlobalReview(false)}
        />
      )}

      {/* 全局 Toast 反馈 */}
      {toast && (
        <div
          className="fixed left-1/2 top-5 z-[60] -translate-x-1/2 rounded-full bg-ink/95 px-4 py-2 text-xs font-medium text-paper shadow-lg dark:bg-night-text dark:text-night"
          style={{ marginTop: 'var(--safe-top)' }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
