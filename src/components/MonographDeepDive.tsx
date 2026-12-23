import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  BookOpen,
  Brain,
  CheckCircle2,
  Link2,
  ListTree,
  Loader2,
  MessageSquareText,
  Network,
  NotebookPen,
  Pause,
  Play,
  Quote,
  Share2,
  SkipForward,
  Sparkles,
  Square,
  Volume2,
  Bookmark,
  ChevronRight,
} from 'lucide-react';
import { ClassicQuote, DeepDiveModuleKey, Monograph, RecallToolTab } from '../types';
import { ALL_MODULE_KEYS, MODULE_LABELS, getAccentClasses } from '../utils/format';
import { BookCoverArt } from './visuals/BookCoverArt';
import { ScholarPortrait } from './visuals/ScholarPortrait';
import {
  AuthorTimelineChart,
  ChapterFlowDiagram,
  TheoryDiagramCard,
} from './visuals/AcademicDiagrams';
import { speakChunk, splitTextForTts, stopSpeaking } from '../services/ttsService';

interface MonographDeepDiveProps {
  monograph: Monograph;
  bookNotesCount: number;
  connectionsCount: number;
  dueQuizCount: number;
  onBack: () => void;
  onMarkModuleRead: (moduleKey: DeepDiveModuleKey) => void;
  onOpenOriginalText: () => void;
  onOpenRecallTool: (tab: RecallToolTab) => void;
  onOpenNoteDrawer: (preset?: { sectionRef?: string; quoteRef?: string; title?: string }) => void;
  onOpenQuoteCard: (quote: ClassicQuote) => void;
  onDeepenChapters: () => Promise<void>;
  onExpandQuotes: () => Promise<void>;
  onExpandEssay: () => Promise<void>;
}

export const MonographDeepDive: React.FC<MonographDeepDiveProps> = ({
  monograph,
  bookNotesCount,
  connectionsCount,
  dueQuizCount,
  onBack,
  onMarkModuleRead,
  onOpenOriginalText,
  onOpenRecallTool,
  onOpenNoteDrawer,
  onOpenQuoteCard,
  onDeepenChapters,
  onExpandQuotes,
  onExpandEssay,
}) => {
  const [activeModule, setActiveModule] = useState<DeepDiveModuleKey>('overview');
  const [deepeningPart, setDeepeningPart] = useState<'chapters' | 'quotes' | 'essay' | null>(null);
  const [ttsState, setTtsState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [ttsRate, setTtsRate] = useState<number>(1.0);
  const [ttsChunkIndex, setTtsChunkIndex] = useState<number>(0);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const ttsSessionRef = useRef<number>(0);
  const ttsRateRef = useRef<number>(1.0);
  const accent = getAccentClasses(monograph.coverAccent);

  const ttsChunks = useMemo(() => {
    const fullText = `${monograph.essay.title}。\n摘要：${monograph.essay.abstract}\n${monograph.essay.bodyMarkdown}`;
    return splitTextForTts(fullText);
  }, [monograph.essay]);

  const essayCharCount = useMemo(
    () => monograph.essay.bodyMarkdown.replace(/\s+/g, '').length,
    [monograph.essay.bodyMarkdown]
  );

  // 自动解析论文中的所有 ## 二级标题生成快捷目录
  const essayHeadings = useMemo(() => {
    const lines = monograph.essay.bodyMarkdown.split('\n');
    const list: { id: string; text: string }[] = [];
    lines.forEach((line) => {
      const m = line.match(/^##\s+(.+)/);
      if (m && m[1]) {
        const clean = m[1].replace(/\*\*/g, '').trim();
        list.push({ id: `essay-sec-${list.length}`, text: clean });
      }
    });
    return list;
  }, [monograph.essay.bodyMarkdown]);

  useEffect(() => {
    ttsRateRef.current = ttsRate;
  }, [ttsRate]);

  // 组件退出或切换著作时自动停止语音伴读
  useEffect(() => {
    ttsSessionRef.current += 1;
    setTtsState('idle');
    setTtsChunkIndex(0);
    setTtsError(null);
    stopSpeaking();
    return () => {
      ttsSessionRef.current += 1;
      stopSpeaking();
    };
  }, [monograph.id]);

  const startSpeakingFrom = async (startIdx: number, rateOverride?: number) => {
    if (ttsChunks.length === 0) return;
    const sessionId = ++ttsSessionRef.current;
    const useRate = rateOverride ?? ttsRateRef.current;
    setTtsError(null);
    setTtsState('playing');

    for (let i = startIdx; i < ttsChunks.length; i++) {
      if (ttsSessionRef.current !== sessionId) return;
      setTtsChunkIndex(i);
      try {
        await speakChunk(ttsChunks[i], useRate);
      } catch (err) {
        if (ttsSessionRef.current !== sessionId) return;
        setTtsState('idle');
        setTtsError(
          err instanceof Error
            ? err.message
            : '系统语音引擎启动失败，请检查手机是否已启用中文文字转语音（TTS）服务。'
        );
        return;
      }
    }

    if (ttsSessionRef.current === sessionId) {
      setTtsState('idle');
      setTtsChunkIndex(0);
    }
  };

  const handleToggleTts = async () => {
    if (ttsState === 'playing') {
      ttsSessionRef.current += 1;
      await stopSpeaking();
      setTtsState('paused');
      return;
    }
    const resumeIdx = ttsState === 'paused' ? ttsChunkIndex : 0;
    startSpeakingFrom(resumeIdx);
  };

  const handleStopTts = async () => {
    ttsSessionRef.current += 1;
    await stopSpeaking();
    setTtsState('idle');
    setTtsChunkIndex(0);
    setTtsError(null);
  };

  const handleSkipNextChunk = async () => {
    if (ttsChunks.length === 0) return;
    const nextIdx = Math.min(ttsChunks.length - 1, ttsChunkIndex + 1);
    await stopSpeaking();
    startSpeakingFrom(nextIdx);
  };

  const handleCycleRate = async () => {
    const next = ttsRate === 1.0 ? 1.25 : ttsRate === 1.25 ? 1.5 : 1.0;
    setTtsRate(next);
    ttsRateRef.current = next;
    if (ttsState === 'playing') {
      await stopSpeaking();
      startSpeakingFrom(ttsChunkIndex, next);
    }
  };

  // 切换到某一模块时自动记录精读进度
  useEffect(() => {
    if (!monograph.readModules.includes(activeModule)) {
      onMarkModuleRead(activeModule);
    }
  }, [activeModule, monograph.id]);

  const activeIndex = ALL_MODULE_KEYS.indexOf(activeModule);
  const nextModule =
    activeIndex < ALL_MODULE_KEYS.length - 1 ? ALL_MODULE_KEYS[activeIndex + 1] : null;

  return (
    <div className="min-h-screen bg-paper pb-24 dark:bg-night">
      {/* 顶部粘性操作栏 */}
      <header className="sticky top-0 z-20 border-b border-paper-border bg-paper/95 backdrop-blur-md pt-safe dark:border-night-border dark:bg-night/95">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-3 py-2.5">
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink hover:bg-paper-warm dark:text-night-text dark:hover:bg-night-elevated"
            aria-label="返回"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <h1 className="truncate font-serif text-sm font-bold text-ink dark:text-night-text">
              《{monograph.title}》
            </h1>
            <p className="truncate text-[11px] text-ink-subtle dark:text-night-muted">
              {monograph.author} · 精读 {monograph.readingProgress}%
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenOriginalText}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-cinnabar px-3 py-1.5 text-xs font-medium text-paper shadow-sm transition hover:bg-cinnabar-light active:scale-95"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>阅读原著</span>
          </button>
        </div>

        {/* 7 大模块横向导航条 */}
        <div className="no-scrollbar mx-auto flex max-w-2xl gap-1 overflow-x-auto px-3 pb-2">
          {ALL_MODULE_KEYS.map((key) => {
            const active = activeModule === key;
            const done = monograph.readModules.includes(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setActiveModule(key);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs transition ${
                  active
                    ? 'bg-ink font-medium text-paper dark:bg-night-text dark:text-night'
                    : 'bg-paper-warm/80 text-ink-muted hover:text-ink dark:bg-night-surface dark:text-night-muted'
                }`}
              >
                {done && !active && <CheckCircle2 className="h-3 w-3 text-emerald-700 dark:text-emerald-400" />}
                <span>{MODULE_LABELS[key].short}</span>
              </button>
            );
          })}
        </div>

        {/* Recall 级知识研学快捷条：聊天 / 连接 / 测验 / 图谱 */}
        <div className="mx-auto grid max-w-2xl grid-cols-4 gap-1.5 border-t border-paper-border/70 px-3 py-2 dark:border-night-border/70">
          <button
            type="button"
            onClick={() => onOpenRecallTool('chat')}
            className="flex items-center justify-center gap-1 rounded-lg bg-paper-warm/70 py-1.5 text-[11px] font-medium text-ink-muted transition hover:bg-cinnabar/10 hover:text-cinnabar dark:bg-night-surface dark:text-night-muted dark:hover:text-[#E28A77]"
          >
            <MessageSquareText className="h-3.5 w-3.5" />
            <span>聊天</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenRecallTool('connections')}
            className="flex items-center justify-center gap-1 rounded-lg bg-paper-warm/70 py-1.5 text-[11px] font-medium text-ink-muted transition hover:bg-cinnabar/10 hover:text-cinnabar dark:bg-night-surface dark:text-night-muted dark:hover:text-[#E28A77]"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>连接 {connectionsCount}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenRecallTool('quiz')}
            className="relative flex items-center justify-center gap-1 rounded-lg bg-paper-warm/70 py-1.5 text-[11px] font-medium text-ink-muted transition hover:bg-cinnabar/10 hover:text-cinnabar dark:bg-night-surface dark:text-night-muted dark:hover:text-[#E28A77]"
          >
            <Brain className="h-3.5 w-3.5" />
            <span>测验</span>
            {dueQuizCount > 0 && (
              <span className="rounded-full bg-cinnabar px-1.5 text-[9px] font-bold text-paper">
                {dueQuizCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onOpenRecallTool('graph')}
            className="flex items-center justify-center gap-1 rounded-lg bg-paper-warm/70 py-1.5 text-[11px] font-medium text-ink-muted transition hover:bg-cinnabar/10 hover:text-cinnabar dark:bg-night-surface dark:text-night-muted dark:hover:text-[#E28A77]"
          >
            <Network className="h-3.5 w-3.5" />
            <span>图谱</span>
          </button>
        </div>
      </header>

      {/* 主内容区 */}
      <main className="mx-auto max-w-2xl px-4 pt-5">
        {/* 顶部著作扉页摘要条（典藏书封 + 元数据） */}
        {activeModule === 'overview' && (
          <div className="mb-5 rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface">
            <div className="flex gap-4">
              <BookCoverArt
                title={monograph.title}
                originalTitle={monograph.originalTitle}
                author={monograph.author}
                publishYear={monograph.publishYear}
                discipline={monograph.discipline}
                accent={monograph.coverAccent}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${accent.badge}`}>
                    {monograph.discipline}
                  </span>
                  {monograph.subDisciplines?.slice(0, 2).map((sub) => (
                    <span
                      key={sub}
                      className="rounded-full bg-paper-warm px-2 py-0.5 text-[10px] text-ink-muted dark:bg-night-elevated dark:text-night-muted"
                    >
                      {sub}
                    </span>
                  ))}
                </div>
                <h2 className="mt-2 font-serif text-xl font-bold text-ink dark:text-night-text">
                  《{monograph.title}》
                </h2>
                {monograph.originalTitle && (
                  <p className="mt-0.5 font-display text-xs italic text-ink-subtle dark:text-night-muted">
                    {monograph.originalTitle}
                  </p>
                )}
                <p className="mt-2 text-xs font-medium text-ink-muted dark:text-night-text/80">
                  {monograph.author} · {monograph.publishYear}
                </p>
              </div>
            </div>

            <div className="mt-4 border-l-2 border-cinnabar pl-3.5 dark:border-[#D97A66]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-cinnabar dark:text-[#D97A66]">
                核心命题 · Thesis Statement
              </p>
              <p className="mt-1 font-serif text-[15px] leading-relaxed text-ink dark:text-night-text">
                {monograph.thesisStatement}
              </p>
            </div>
          </div>
        )}

        {/* 模块 1：著作概览 */}
        {activeModule === 'overview' && (
          <section className="space-y-5">
            <div className="rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface">
              <h3 className="mb-3 font-serif text-base font-bold text-ink dark:text-night-text">
                一、全书内容导览
              </h3>
              <div className="academic-prose text-[15px] text-ink/90 dark:text-night-text/90">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{monograph.overview.summary}</ReactMarkdown>
              </div>
            </div>

            <div className="rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface">
              <h3 className="mb-3 font-serif text-base font-bold text-cinnabar dark:text-[#D97A66]">
                二、核心问题意识
              </h3>
              <div className="academic-prose text-[15px] text-ink/90 dark:text-night-text/90">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{monograph.overview.coreProblem}</ReactMarkdown>
              </div>
            </div>

            <div className="rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface">
              <h3 className="mb-3 font-serif text-base font-bold text-ultramarine dark:text-blue-300">
                三、方法论与论证路径
              </h3>
              <div className="academic-prose text-[15px] text-ink/90 dark:text-night-text/90">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{monograph.overview.methodology}</ReactMarkdown>
              </div>
            </div>
          </section>
        )}

        {/* 模块 2：作者与学术脉络 */}
        {activeModule === 'author' && (
          <section className="space-y-5">
            <div className="rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface">
              <div className="flex items-center gap-4 border-b border-paper-border/70 pb-4 dark:border-night-border">
                <ScholarPortrait
                  author={monograph.author}
                  authorOriginal={monograph.authorOriginal}
                  size="lg"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cinnabar dark:text-[#E28A77]">
                    SCHOLAR PROFILE · 学者档案
                  </span>
                  <h2 className="mt-0.5 font-serif text-xl font-bold text-ink dark:text-night-text">
                    {monograph.author}
                  </h2>
                  {monograph.authorOriginal && (
                    <p className="font-display text-sm italic text-ink-subtle dark:text-night-muted">
                      {monograph.authorOriginal}
                    </p>
                  )}
                </div>
              </div>
              <h3 className="mb-2 mt-4 font-serif text-sm font-bold text-cinnabar dark:text-[#D97A66]">
                生平与思想转折
              </h3>
              <div className="academic-prose text-[15px] text-ink/90 dark:text-night-text/90">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{monograph.authorContext.biography}</ReactMarkdown>
              </div>
            </div>

            {/* 出版史横向时间轴图表 */}
            <AuthorTimelineChart monograph={monograph} />

            <div className="rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface">
              <h3 className="mb-2.5 font-serif text-base font-bold text-ink dark:text-night-text">
                学术师承与思想谱系
              </h3>
              <div className="academic-prose text-[15px] text-ink/90 dark:text-night-text/90">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{monograph.authorContext.lineage}</ReactMarkdown>
              </div>
            </div>

            <div className="rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface">
              <h3 className="mb-3 font-serif text-base font-bold text-ink dark:text-night-text">
                主要代表作年表
              </h3>
              <div className="space-y-3">
                {monograph.authorContext.majorWorks.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex gap-3 border-l-2 border-paper-border pl-3.5 dark:border-night-border"
                  >
                    <span className="shrink-0 font-display text-sm font-semibold text-cinnabar dark:text-[#D97A66]">
                      {w.year}
                    </span>
                    <div>
                      <p className="font-serif text-sm font-bold text-ink dark:text-night-text">
                        《{w.title}》
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                        {w.note}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-paper-border bg-paper-warm/70 p-5 dark:border-night-border dark:bg-night-surface">
              <h3 className="mb-2 font-serif text-sm font-bold text-ultramarine dark:text-blue-300">
                思想史坐标定位
              </h3>
              <p className="academic-prose text-[15px] text-ink/90 dark:text-night-text/90">
                {monograph.authorContext.historicalCoordinate}
              </p>
            </div>
          </section>
        )}

        {/* 模块 3：成书背景 */}
        {activeModule === 'background' && (
          <section className="space-y-5">
            {[
              { title: '一、时代语境与精神危机', content: monograph.historicalContext.eraContext },
              { title: '二、学术争论与交锋对象', content: monograph.historicalContext.academicDebates },
              { title: '三、知识史位置与后世回响', content: monograph.historicalContext.knowledgePosition },
            ].map((block) => (
              <div
                key={block.title}
                className="rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface"
              >
                <h3 className="mb-3 font-serif text-base font-bold text-ink dark:text-night-text">
                  {block.title}
                </h3>
                <div className="academic-prose text-[15px] text-ink/90 dark:text-night-text/90">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{block.content}</ReactMarkdown>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* 模块 4：逐章精要 */}
        {activeModule === 'chapters' && (
          <section className="space-y-4">
            <ChapterFlowDiagram monograph={monograph} />
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-ink-subtle dark:text-night-muted">
                共 {monograph.chapters.length} 节深度论证还原与文本细读
              </p>
              <button
                type="button"
                disabled={deepeningPart !== null}
                onClick={async () => {
                  setDeepeningPart('chapters');
                  try {
                    await onDeepenChapters();
                  } finally {
                    setDeepeningPart(null);
                  }
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-cinnabar/40 bg-cinnabar/10 px-3 py-1 text-[11px] font-medium text-cinnabar disabled:opacity-60 dark:border-[#D97A66]/40 dark:text-[#E28A77]"
              >
                {deepeningPart === 'chapters' ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                {deepeningPart === 'chapters' ? 'AI 深度扩写中…' : 'AI 扩写逐章细读'}
              </button>
            </div>
            {monograph.chapters.map((ch, idx) => (
              <article
                key={idx}
                className="rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold tracking-wider text-cinnabar dark:text-[#D97A66]">
                      {ch.number}
                    </span>
                    <h3 className="mt-0.5 font-serif text-lg font-bold text-ink dark:text-night-text">
                      {ch.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenNoteDrawer({
                        sectionRef: `${ch.number} · ${ch.title}`,
                        title: `读《${monograph.title}》${ch.number}`,
                      })
                    }
                    className="shrink-0 rounded-lg border border-paper-border px-2.5 py-1 text-[11px] text-ink-muted hover:border-cinnabar hover:text-cinnabar dark:border-night-border dark:text-night-muted"
                  >
                    记笔记
                  </button>
                </div>

                <p className="mt-3 font-serif text-[14.5px] leading-[1.85] text-ink/90 dark:text-night-text/90">
                  {ch.coreArgument}
                </p>

                {ch.keyNodes.length > 0 && (
                  <ul className="mt-3.5 space-y-1.5 border-t border-paper-border/70 pt-3 dark:border-night-border">
                    {ch.keyNodes.map((node, nIdx) => (
                      <li
                        key={nIdx}
                        className="flex items-start gap-2 text-xs leading-relaxed text-ink-muted dark:text-night-muted"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cinnabar/70 dark:bg-[#D97A66]" />
                        <span>{node}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {ch.textEvidence && (
                  <div className="mt-3.5 rounded-xl border-l-2 border-ultramarine/60 bg-paper-warm/70 p-3.5 text-xs leading-[1.8] text-ink/90 dark:bg-night-elevated/70 dark:text-night-text/90">
                    <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-ultramarine dark:text-blue-300">
                      文本细读与例证剖析
                    </span>
                    <p className="font-serif">{ch.textEvidence}</p>
                  </div>
                )}
              </article>
            ))}
          </section>
        )}

        {/* 模块 5：核心思想提炼（概念卡片 + 学术原理图） */}
        {activeModule === 'concepts' && (
          <section className="space-y-4">
            <TheoryDiagramCard monograph={monograph} />
            {monograph.concepts.map((c, idx) => (
              <article
                key={c.id || idx}
                className="overflow-hidden rounded-2xl border border-paper-border bg-paper-card dark:border-night-border dark:bg-night-surface"
              >
                <div className="flex items-center justify-between border-b border-paper-border bg-paper-warm/60 px-5 py-3 dark:border-night-border dark:bg-night-elevated/60">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-ink dark:text-night-text">
                      {c.term}
                    </h3>
                    {c.originalTerm && (
                      <p className="font-display text-xs italic text-cinnabar dark:text-[#D97A66]">
                        {c.originalTerm}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenNoteDrawer({
                        sectionRef: `核心概念 · ${c.term}`,
                        title: `概念辨析：${c.term}`,
                      })
                    }
                    className="rounded-lg border border-paper-border bg-paper-card px-2.5 py-1 text-[11px] text-ink-muted dark:border-night-border dark:bg-night-surface"
                  >
                    + 札记
                  </button>
                </div>

                <div className="space-y-3 p-5 text-[14.5px]">
                  <div>
                    <span className="text-[11px] font-semibold tracking-wider text-ink-subtle dark:text-night-muted">
                      概念界定
                    </span>
                    <p className="mt-1 font-serif leading-relaxed text-ink/90 dark:text-night-text/90">
                      {c.definition}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold tracking-wider text-ultramarine dark:text-blue-300">
                      运作逻辑
                    </span>
                    <p className="mt-1 font-serif leading-relaxed text-ink/90 dark:text-night-text/90">
                      {c.mechanism}
                    </p>
                  </div>
                  <div className="rounded-xl bg-paper-warm/70 p-3.5 dark:bg-night-elevated/60">
                    <span className="text-[11px] font-semibold tracking-wider text-cinnabar dark:text-[#D97A66]">
                      当代启示
                    </span>
                    <p className="mt-1 font-serif text-[14px] leading-relaxed text-ink/90 dark:text-night-text/90">
                      {c.contemporaryRelevance}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}

        {/* 模块 6：原典金句汇总 */}
        {activeModule === 'quotes' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-ink-subtle dark:text-night-muted">
                已收录 {monograph.quotes.length} 条原典金句与深度学术笺注
              </p>
              <button
                type="button"
                disabled={deepeningPart !== null}
                onClick={async () => {
                  setDeepeningPart('quotes');
                  try {
                    await onExpandQuotes();
                  } finally {
                    setDeepeningPart(null);
                  }
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-cinnabar/40 bg-cinnabar/10 px-3 py-1 text-[11px] font-medium text-cinnabar disabled:opacity-60 dark:border-[#D97A66]/40 dark:text-[#E28A77]"
              >
                {deepeningPart === 'quotes' ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                {deepeningPart === 'quotes' ? 'AI 增补中…' : 'AI 增补深度金句'}
              </button>
            </div>
            {monograph.quotes.map((q, idx) => (
              <article
                key={q.id || idx}
                className="rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-cinnabar dark:text-[#D97A66]">
                    <Quote className="h-3.5 w-3.5" />
                    {q.chapter}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenQuoteCard(q)}
                      className="inline-flex items-center gap-1 rounded-lg border border-paper-border px-2 py-1 text-[11px] text-ink-muted hover:text-ink dark:border-night-border dark:text-night-muted"
                    >
                      <Share2 className="h-3 w-3" />
                      卡片
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenNoteDrawer({
                          sectionRef: q.chapter,
                          quoteRef: q.text,
                          title: `金句随感 · ${q.chapter}`,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-cinnabar/10 px-2 py-1 text-[11px] font-medium text-cinnabar dark:bg-cinnabar/25 dark:text-[#E28A77]"
                    >
                      <Bookmark className="h-3 w-3" />
                      收进笔记
                    </button>
                  </div>
                </div>

                <blockquote className="font-serif text-[16px] font-medium leading-[1.85] text-ink dark:text-night-text">
                  “{q.text}”
                </blockquote>
                {q.originalText && (
                  <p className="mt-2 font-display text-sm italic text-ink-subtle dark:text-night-muted">
                    {q.originalText}
                  </p>
                )}
                <p className="mt-3 border-t border-paper-border/70 pt-2.5 text-xs leading-relaxed text-ink-muted dark:border-night-border dark:text-night-muted">
                  <strong className="font-medium text-ink dark:text-night-text">评注：</strong>
                  {q.commentary}
                </p>
              </article>
            ))}
          </section>
        )}

        {/* 模块 7：权威期刊水准深度解读论文 */}
        {activeModule === 'essay' && (
          <article className="rounded-2xl border border-paper-border bg-paper-card p-5 sm:p-7 dark:border-night-border dark:bg-night-surface">
            <div className="border-b border-paper-border pb-5 text-center dark:border-night-border">
              <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-cinnabar dark:text-[#D97A66]">
                LOGOS ACADEMIC REVIEW · 权威期刊水准专论
              </span>
              <h2 className="mt-2.5 font-serif text-xl font-bold leading-snug text-ink sm:text-2xl dark:text-night-text">
                {monograph.essay.title}
              </h2>
              {monograph.essay.subtitle && (
                <p className="mt-1.5 font-serif text-sm text-ink-muted dark:text-night-muted">
                  —— {monograph.essay.subtitle}
                </p>
              )}

              {/* 精确字数徽章 + 5500+ 字深度续写升级按钮 */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[11px]">
                <span className="rounded-full bg-paper-warm px-2.5 py-1 font-mono text-ink-muted dark:bg-night-elevated dark:text-night-muted">
                  正文约 {essayCharCount.toLocaleString()} 字 · 精读 {Math.max(8, Math.round(essayCharCount / 320))} 分钟
                </span>
                <button
                  type="button"
                  disabled={deepeningPart !== null}
                  onClick={async () => {
                    setDeepeningPart('essay');
                    try {
                      await onExpandEssay();
                    } finally {
                      setDeepeningPart(null);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-cinnabar/40 bg-cinnabar/10 px-3 py-1 font-medium text-cinnabar disabled:opacity-60 dark:border-[#D97A66]/40 dark:text-[#E28A77]"
                >
                  {deepeningPart === 'essay' ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  {deepeningPart === 'essay'
                    ? '正在深度续写 2800+ 字…'
                    : essayCharCount < 5000
                      ? 'AI 深度续写至 5500+ 字'
                      : 'AI 继续深化续写'}
                </button>
              </div>

              {/* 期刊长文语音伴读控制器（原生 Android TTS 分段播客模式） */}
              <div className="mt-4 flex flex-col items-center gap-2">
                <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-paper-border bg-paper-warm/80 px-3.5 py-1.5 text-xs dark:border-night-border dark:bg-night-elevated">
                  <Volume2 className={`h-3.5 w-3.5 text-cinnabar dark:text-[#E28A77] ${ttsState === 'playing' ? 'animate-pulse' : ''}`} />
                  <button
                    type="button"
                    onClick={handleToggleTts}
                    className="inline-flex items-center gap-1 font-medium text-ink dark:text-night-text"
                  >
                    {ttsState === 'playing' ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        暂停伴读
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        {ttsState === 'paused' ? '继续伴读' : '语音伴读'}
                      </>
                    )}
                  </button>

                  {ttsState !== 'idle' && (
                    <>
                      <span className="font-mono text-[10px] text-ink-subtle dark:text-night-muted">
                        第 {ttsChunkIndex + 1}/{ttsChunks.length} 段
                      </span>
                      <button
                        type="button"
                        onClick={handleSkipNextChunk}
                        className="rounded p-0.5 text-ink-subtle hover:text-ink dark:hover:text-night-text"
                        title="下一段"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleStopTts}
                        className="rounded p-0.5 text-ink-subtle hover:text-cinnabar"
                        title="停止朗读"
                      >
                        <Square className="h-3 w-3" />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={handleCycleRate}
                    className="rounded-full bg-paper-card px-2 py-0.5 text-[10px] font-mono text-ink-muted dark:bg-night-surface dark:text-night-muted"
                    title="切换语速"
                  >
                    {ttsRate.toFixed(2).replace(/\.00$/, '')}x
                  </button>
                </div>

                {ttsError && (
                  <p className="max-w-md text-[11px] text-red-700 dark:text-red-400">
                    {ttsError}
                  </p>
                )}
              </div>
            </div>

            {/* 摘要与关键词 */}
            <div className="my-5 rounded-xl bg-paper-warm/80 p-4 dark:bg-night-elevated/70">
              <p className="font-serif text-[13.5px] leading-[1.8] text-ink/90 dark:text-night-text/90">
                <strong className="font-bold text-ink dark:text-night-text">摘要：</strong>
                {monograph.essay.abstract}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-ink dark:text-night-text">关键词：</span>
                {monograph.essay.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-md bg-paper-card px-2 py-0.5 text-xs text-cinnabar dark:bg-night-surface dark:text-[#D97A66]"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>

            {/* 长文快捷目录导航（支持 5000+ 字论文快速定位） */}
            {essayHeadings.length > 0 && (
              <div className="mb-5 rounded-xl border border-paper-border/80 bg-paper p-3.5 dark:border-night-border dark:bg-night">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-ink-muted dark:text-night-muted">
                  <ListTree className="h-3.5 w-3.5 text-cinnabar" />
                  论文章节目录（点击快速跳转）
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {essayHeadings.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        const el = document.getElementById(h.id);
                        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="rounded-lg bg-paper-warm/80 px-2.5 py-1 text-left text-[11px] text-ink-muted transition hover:bg-cinnabar/15 hover:text-cinnabar dark:bg-night-surface dark:text-night-muted dark:hover:text-[#E28A77]"
                    >
                      {h.text}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 论文正文 Markdown */}
            <div className="academic-prose text-[15.5px] text-ink/95 dark:text-night-text/95">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h2: ({ children, ...props }) => {
                    const text = String(children).replace(/\*\*/g, '').trim();
                    const matched = essayHeadings.find((h) => h.text === text);
                    return (
                      <h2 id={matched?.id} className="scroll-mt-36" {...props}>
                        {children}
                      </h2>
                    );
                  },
                }}
              >
                {monograph.essay.bodyMarkdown}
              </ReactMarkdown>
            </div>

            {/* 参考文献 */}
            {monograph.essay.references.length > 0 && (
              <div className="mt-8 border-t border-paper-border pt-5 dark:border-night-border">
                <h3 className="mb-3 font-serif text-sm font-bold tracking-wider text-ink dark:text-night-text">
                  参考文献与延伸阅读
                </h3>
                <ol className="space-y-2 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                  {monograph.essay.references.map((ref, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="shrink-0 font-mono text-ink-subtle">[{idx + 1}]</span>
                      <span>{ref}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </article>
        )}

        {/* 底部下一模块引导 */}
        {nextModule && (
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setActiveModule(nextModule);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-paper-border bg-paper-card px-4 py-2.5 text-xs font-medium text-ink shadow-sm transition hover:border-cinnabar dark:border-night-border dark:bg-night-surface dark:text-night-text"
            >
              <span>下一模块：{MODULE_LABELS[nextModule].full}</span>
              <ChevronRight className="h-4 w-4 text-cinnabar" />
            </button>
          </div>
        )}
      </main>

      {/* 右下角悬浮笔记按钮 */}
      <button
        type="button"
        onClick={() =>
          onOpenNoteDrawer({
            sectionRef: MODULE_LABELS[activeModule].full,
          })
        }
        className="fixed bottom-6 right-5 z-20 flex items-center gap-2 rounded-full bg-ink px-4 py-3 text-xs font-medium text-paper shadow-lg transition hover:bg-cinnabar active:scale-95 dark:bg-cinnabar dark:text-paper"
        style={{ marginBottom: 'var(--safe-bottom)' }}
      >
        <NotebookPen className="h-4 w-4" />
        <span>记笔记{bookNotesCount > 0 ? ` (${bookNotesCount})` : ''}</span>
      </button>
    </div>
  );
};
