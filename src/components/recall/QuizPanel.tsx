import React, { useMemo, useState } from 'react';
import {
  Award,
  BookmarkPlus,
  Brain,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquareQuote,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { AIConfig, Monograph, QuizCard } from '../../types';
import { applySm2Review } from '../../services/knowledgeGraph';
import {
  FeynmanEvaluation,
  FullTextRagContext,
  evaluateFeynmanAnswer,
  generateQuizzesWithAI,
} from '../../services/recallAI';

interface QuizPanelProps {
  monograph: Monograph;
  cards: QuizCard[];
  aiConfig: AIConfig;
  fullTextContext?: FullTextRagContext;
  onUpdateCard: (card: QuizCard) => Promise<void>;
  onAddCards: (cards: QuizCard[]) => Promise<void>;
  onSaveToNote?: (title: string, content: string) => void;
  onToast: (msg: string) => void;
}

export const QuizPanel: React.FC<QuizPanelProps> = ({
  monograph,
  cards,
  aiConfig,
  fullTextContext,
  onUpdateCard,
  onAddCards,
  onSaveToNote,
  onToast,
}) => {
  const [subMode, setSubMode] = useState<'mcq' | 'feynman'>('mcq');
  const [filterDueOnly, setFilterDueOnly] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [generating, setGenerating] = useState(false);

  // 费曼答辩状态
  const feynmanPrompts = useMemo(() => {
    const firstConcept = monograph.concepts[0]?.term || '核心概念';
    const secondConcept = monograph.concepts[1]?.term || '方法论';
    return [
      `请用你自己的话，向一位从未读过《${monograph.title}》的朋友解释「${firstConcept}」究竟是什么意思，以及它如何支撑起全书的核心命题？`,
      `在《${monograph.title}》中，${monograph.author}提出「${secondConcept}」是为了反驳何种传统观点？你认为它在当代社会面临哪些新挑战？`,
      `如果让你用 3 分钟概括《${monograph.title}》最震撼你的思想洞见，并提出一个批判性质疑，你会怎么说？`,
    ];
  }, [monograph]);

  const [feynmanIdx, setFeynmanIdx] = useState(0);
  const [feynmanAnswer, setFeynmanAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<FeynmanEvaluation | null>(null);

  const now = Date.now();
  const dueCards = useMemo(() => cards.filter((c) => c.nextReviewAt <= now), [cards, now]);
  const masteredCount = useMemo(() => cards.filter((c) => c.repetitions >= 2).length, [cards]);

  const activeList = filterDueOnly ? dueCards : cards;
  const currentCard = activeList[currentIdx] || activeList[0] || null;

  const handleGenerate = async () => {
    if (!aiConfig.apiKey.trim()) {
      onToast('请先在「设置 / AI 引擎」配置 API Key 以生成新测验题');
      return;
    }
    setGenerating(true);
    try {
      const created = await generateQuizzesWithAI(
        aiConfig,
        monograph,
        cards.map((c) => c.question),
        fullTextContext
      );
      if (created.length === 0) throw new Error('未能解析出有效测验题，请重试');
      await onAddCards(created);
      setCurrentIdx(cards.length);
      setSelectedOption(null);
      onToast(`已为《${monograph.title}》新生成 ${created.length} 道学术测验题`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : '生成测验题失败');
    } finally {
      setGenerating(false);
    }
  };

  const handleRate = async (rating: 'again' | 'good' | 'easy') => {
    if (!currentCard) return;
    const updated = applySm2Review(currentCard, rating);
    await onUpdateCard(updated);
    setSelectedOption(null);
    if (currentIdx < activeList.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      setCurrentIdx(0);
      onToast('本轮复习完成！系统已按遗忘曲线自动排期下次复习');
    }
  };

  const handleEvaluateFeynman = async () => {
    if (!feynmanAnswer.trim()) return;
    if (!aiConfig.apiKey.trim()) {
      onToast('请先在「设置 / AI 引擎」配置 API Key 以启用 AI 费曼答辩评审');
      return;
    }
    setEvaluating(true);
    setEvaluation(null);
    try {
      const res = await evaluateFeynmanAnswer(
        aiConfig,
        monograph,
        feynmanPrompts[feynmanIdx],
        feynmanAnswer.trim()
      );
      setEvaluation(res);
    } catch (err) {
      onToast(err instanceof Error ? err.message : '费曼答辩评审失败');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-4 pb-safe">
      {/* 模式切换：选择题测验 vs 费曼答辩 */}
      <div className="mb-4 grid grid-cols-2 rounded-xl border border-paper-border bg-paper-warm p-1 dark:border-night-border dark:bg-night-surface">
        <button
          type="button"
          onClick={() => setSubMode('mcq')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${
            subMode === 'mcq'
              ? 'bg-paper-card text-ink shadow-sm dark:bg-night-elevated dark:text-night-text'
              : 'text-ink-muted dark:text-night-muted'
          }`}
        >
          <Brain className="h-3.5 w-3.5" />
          遗忘曲线测验 ({dueCards.length})
        </button>
        <button
          type="button"
          onClick={() => setSubMode('feynman')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${
            subMode === 'feynman'
              ? 'bg-paper-card text-cinnabar shadow-sm dark:bg-night-elevated dark:text-[#E28A77]'
              : 'text-ink-muted dark:text-night-muted'
          }`}
        >
          <MessageSquareQuote className="h-3.5 w-3.5" />
          费曼答辩评审
        </button>
      </div>

      {subMode === 'feynman' ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-cinnabar/30 bg-cinnabar-soft/45 p-4 dark:border-[#D97A66]/35 dark:bg-cinnabar/10">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-cinnabar dark:text-[#E28A77]">
                FEYNMAN DEFENSE · 费曼答辩考题 ({feynmanIdx + 1}/{feynmanPrompts.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  setFeynmanIdx((i) => (i + 1) % feynmanPrompts.length);
                  setEvaluation(null);
                }}
                className="inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-ink dark:text-night-muted"
              >
                <RotateCcw className="h-3 w-3" />
                换一题
              </button>
            </div>
            <p className="mt-2 font-serif text-[15px] font-bold leading-relaxed text-ink dark:text-night-text">
              {feynmanPrompts[feynmanIdx]}
            </p>
          </div>

          <textarea
            rows={6}
            value={feynmanAnswer}
            onChange={(e) => setFeynmanAnswer(e.target.value)}
            placeholder="请试着不看原文，用你自己的语言清晰阐述核心逻辑、举一个现实例子或提出你的批判反思…"
            className="w-full rounded-2xl border border-paper-border bg-paper-card p-4 font-serif text-sm leading-relaxed text-ink focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
          />

          <button
            type="button"
            disabled={evaluating || feynmanAnswer.trim().length < 15}
            onClick={handleEvaluateFeynman}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cinnabar py-3 text-xs font-medium text-paper shadow-sm transition hover:bg-cinnabar-light disabled:opacity-50"
          >
            {evaluating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                答辩委员会正在审阅您的阐述…
              </>
            ) : (
              <>
                <Award className="h-4 w-4" />
                提交答辩 · 获取三维学术评审
              </>
            )}
          </button>

          {evaluation && (
            <div className="space-y-4 rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface">
              <div className="flex items-center justify-between border-b border-paper-border pb-3 dark:border-night-border">
                <div>
                  <span className="text-[11px] text-ink-subtle dark:text-night-muted">综合答辩评分</span>
                  <p className="font-display text-3xl font-bold text-cinnabar dark:text-[#E28A77]">
                    {evaluation.overallScore} <span className="text-xs font-normal">/ 100</span>
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div className="rounded-lg bg-paper-warm px-2.5 py-1.5 dark:bg-night-elevated">
                    <p className="text-ink-subtle dark:text-night-muted">准确度</p>
                    <p className="font-bold text-ink dark:text-night-text">{evaluation.accuracyScore}</p>
                  </div>
                  <div className="rounded-lg bg-paper-warm px-2.5 py-1.5 dark:bg-night-elevated">
                    <p className="text-ink-subtle dark:text-night-muted">逻辑力</p>
                    <p className="font-bold text-ink dark:text-night-text">{evaluation.logicScore}</p>
                  </div>
                  <div className="rounded-lg bg-paper-warm px-2.5 py-1.5 dark:bg-night-elevated">
                    <p className="text-ink-subtle dark:text-night-muted">思想深度</p>
                    <p className="font-bold text-ink dark:text-night-text">{evaluation.depthScore}</p>
                  </div>
                </div>
              </div>

              <p className="font-serif text-xs leading-relaxed text-ink dark:text-night-text">
                <strong>评审总评：</strong>
                {evaluation.verdict}
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-emerald-900/5 p-3 text-xs dark:bg-emerald-950/25">
                  <p className="mb-1 font-bold text-emerald-800 dark:text-emerald-300">思想亮点</p>
                  <ul className="space-y-1 text-ink-muted dark:text-night-muted">
                    {evaluation.strengths.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl bg-amber-900/5 p-3 text-xs dark:bg-amber-950/25">
                  <p className="mb-1 font-bold text-amber-800 dark:text-amber-300">盲区与深化建议</p>
                  <ul className="space-y-1 text-ink-muted dark:text-night-muted">
                    {evaluation.blindSpots.map((b, i) => (
                      <li key={i}>• {b}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl bg-paper-warm/80 p-3.5 text-xs leading-relaxed text-ink/90 dark:bg-night-elevated/80 dark:text-night-text/90">
                <p className="mb-1 font-bold text-ultramarine dark:text-blue-300">示范性费曼阐述</p>
                <p className="font-serif">{evaluation.modelAnswer}</p>
              </div>

              {onSaveToNote && (
                <button
                  type="button"
                  onClick={() =>
                    onSaveToNote(
                      `费曼答辩（${evaluation.overallScore}分）· 《${monograph.title}》`,
                      `### 答辩考题\n${feynmanPrompts[feynmanIdx]}\n\n### 我的阐述\n${feynmanAnswer}\n\n### 评审反馈（${evaluation.overallScore}/100）\n${evaluation.verdict}\n\n### 示范性阐述\n${evaluation.modelAnswer}`
                    )
                  }
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-cinnabar/40 py-2 text-xs font-medium text-cinnabar dark:text-[#E28A77]"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  将本次费曼答辩沉淀为笔记
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* 遗忘曲线复习提醒条 */}
          <div className="mb-4 rounded-2xl border border-paper-border bg-paper-warm/80 p-3.5 dark:border-night-border dark:bg-night-surface">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-ink dark:text-night-text">
                  趁还没忘记，及时复习
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted dark:text-night-muted">
                  每次复习都能让遗忘曲线更平缓 · 待复习 <strong className="text-cinnabar">{dueCards.length}</strong> 题 / 已掌握 {masteredCount} / 共 {cards.length} 题
                </p>
              </div>
              <button
                type="button"
                disabled={generating}
                onClick={handleGenerate}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-cinnabar px-3 py-2 text-xs font-medium text-paper disabled:opacity-60"
              >
                {generating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                AI 出题
              </button>
            </div>

            <div className="mt-2.5 flex items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setFilterDueOnly(false);
                  setCurrentIdx(0);
                  setSelectedOption(null);
                }}
                className={`rounded-full px-2.5 py-1 ${
                  !filterDueOnly
                    ? 'bg-ink text-paper dark:bg-night-text dark:text-night'
                    : 'bg-paper-card text-ink-muted dark:bg-night-elevated dark:text-night-muted'
                }`}
              >
                全部题目 ({cards.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilterDueOnly(true);
                  setCurrentIdx(0);
                  setSelectedOption(null);
                }}
                className={`rounded-full px-2.5 py-1 ${
                  filterDueOnly
                    ? 'bg-cinnabar text-paper'
                    : 'bg-paper-card text-ink-muted dark:bg-night-elevated dark:text-night-muted'
                }`}
              >
                今日待复习 ({dueCards.length})
              </button>
            </div>
          </div>

          {!currentCard ? (
            <div className="rounded-2xl border border-paper-border bg-paper-card p-8 text-center dark:border-night-border dark:bg-night-surface">
              <Brain className="mx-auto h-8 w-8 text-cinnabar/60" />
              <p className="mt-3 font-serif text-sm font-semibold text-ink dark:text-night-text">
                {filterDueOnly ? '太棒了！本书今日待复习题目已全部完成' : '本书尚无测验题'}
              </p>
              <p className="mt-1 text-xs text-ink-subtle dark:text-night-muted">
                点击右上角「AI 出题」，即可基于核心概念与期刊论文即时生成 5 道深度学术测验题。
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface">
              <div className="mb-3 flex items-center justify-between text-[11px] text-ink-subtle dark:text-night-muted">
                <span className="rounded-full bg-paper-warm px-2.5 py-0.5 font-medium text-cinnabar dark:bg-night-elevated dark:text-[#E28A77]">
                  #{currentCard.conceptTag}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  第 {Math.min(currentIdx + 1, activeList.length)} / {activeList.length} 题
                </span>
              </div>

              <h4 className="font-serif text-[15.5px] font-bold leading-relaxed text-ink dark:text-night-text">
                {currentCard.question}
              </h4>

              <div className="mt-4 space-y-2.5">
                {currentCard.options.map((opt, idx) => {
                  const answered = selectedOption !== null;
                  const isChosen = selectedOption === idx;
                  const isCorrect = idx === currentCard.correctIndex;

                  let cls =
                    'border-paper-border bg-paper text-ink hover:border-cinnabar/50 dark:border-night-border dark:bg-night dark:text-night-text';
                  if (answered) {
                    if (isCorrect) {
                      cls =
                        'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-200';
                    } else if (isChosen && !isCorrect) {
                      cls =
                        'border-red-500 bg-red-50 text-red-900 dark:border-red-600 dark:bg-red-950/40 dark:text-red-200';
                    } else {
                      cls = 'border-paper-border/60 opacity-55 dark:border-night-border';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => setSelectedOption(idx)}
                      className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left text-xs leading-relaxed transition ${cls}`}
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current/30 text-[10px] font-bold">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="flex-1">{opt}</span>
                      {answered && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      )}
                      {answered && isChosen && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-red-600" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="mt-5 space-y-4 border-t border-paper-border pt-4 dark:border-night-border">
                  <div className="rounded-xl bg-paper-warm/80 p-3.5 text-xs leading-relaxed text-ink/90 dark:bg-night-elevated/80 dark:text-night-text/90">
                    <strong className="font-bold text-cinnabar dark:text-[#E28A77]">学术解析：</strong>
                    {currentCard.explanation}
                  </div>

                  <div>
                    <p className="mb-2 text-center text-[11px] text-ink-subtle dark:text-night-muted">
                      评估本题掌握度，系统将自动安排下次复习时间
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleRate('again')}
                        className="rounded-xl border border-red-300 bg-red-50 py-2 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                      >
                        生疏 · 1天后
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRate('good')}
                        className="rounded-xl border border-amber-300 bg-amber-50 py-2 text-xs font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300"
                      >
                        模糊 · {currentCard.repetitions === 0 ? '1' : '3'}天后
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRate('easy')}
                        className="rounded-xl border border-emerald-400 bg-emerald-50 py-2 text-xs font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                      >
                        掌握 · {Math.max(4, Math.round((currentCard.intervalDays || 3) * 2.5))}天后
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeList.length > 1 && selectedOption === null && (
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => (i + 1) % activeList.length)}
                    className="inline-flex items-center gap-1 text-xs text-ink-subtle hover:text-ink"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    跳过此题
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
