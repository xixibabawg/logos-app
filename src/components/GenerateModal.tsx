import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Dices, Loader2, Sparkles, X } from 'lucide-react';
import {
  AIConfig,
  ALL_DISCIPLINES,
  CanonEntry,
  Discipline,
  Monograph,
  PipelineProgress,
} from '../types';
import {
  generateMonographWithPipeline,
  generateRandomHistoryMonograph,
} from '../services/aiPipeline';

interface GenerateModalProps {
  aiConfig: AIConfig;
  existingTitles: string[];
  preset?: Partial<CanonEntry>;
  initialMode?: 'specific' | 'random';
  onClose: () => void;
  onSuccess: (monograph: Monograph) => void;
  onGoSettings: () => void;
}

export const GenerateModal: React.FC<GenerateModalProps> = ({
  aiConfig,
  existingTitles,
  preset,
  initialMode = 'specific',
  onClose,
  onSuccess,
  onGoSettings,
}) => {
  const [mode, setMode] = useState<'specific' | 'random'>(
    preset?.title ? 'specific' : initialMode
  );
  const [bookTitle, setBookTitle] = useState(preset?.title || '');
  const [authorHint, setAuthorHint] = useState(preset?.author || '');
  const [disciplineHint, setDisciplineHint] = useState<Discipline | ''>(preset?.discipline || '');
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<PipelineProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hasApiKey = Boolean(aiConfig.apiKey.trim());

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'specific' && !bookTitle.trim()) {
      setError('请输入目标学术著作书名。');
      return;
    }
    setError(null);
    setIsRunning(true);
    try {
      if (mode === 'random') {
        const { monograph } = await generateRandomHistoryMonograph(
          aiConfig,
          existingTitles,
          (p) => setProgress(p),
          disciplineHint
        );
        onSuccess(monograph);
      } else {
        const result = await generateMonographWithPipeline(
          aiConfig,
          {
            bookTitle: bookTitle.trim(),
            authorHint: authorHint.trim() || undefined,
            disciplineHint,
          },
          (p) => setProgress(p)
        );
        onSuccess(result);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败，请检查网络或 API 配置。');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-lg rounded-t-2xl border border-paper-border bg-paper p-5 shadow-2xl dark:border-night-border dark:bg-night sm:rounded-2xl pb-safe">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {mode === 'random' ? (
              <Dices className="h-5 w-5 text-cinnabar dark:text-[#D97A66]" />
            ) : (
              <Sparkles className="h-5 w-5 text-cinnabar dark:text-[#D97A66]" />
            )}
            <h2 className="font-serif text-lg font-bold text-ink dark:text-night-text">
              {mode === 'random' ? '浩瀚学术史 · 随机漫游' : 'AI 学术研读引擎 · 生成新著作'}
            </h2>
          </div>
          {!isRunning && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-ink-subtle hover:bg-paper-warm dark:hover:bg-night-elevated"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* 模式切换 */}
        {hasApiKey && (
          <div className="mb-4 grid grid-cols-2 rounded-xl border border-paper-border bg-paper-warm p-1 dark:border-night-border dark:bg-night-surface">
            <button
              type="button"
              disabled={isRunning}
              onClick={() => setMode('random')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${
                mode === 'random'
                  ? 'bg-paper-card text-cinnabar shadow-sm dark:bg-night-elevated dark:text-[#D97A66]'
                  : 'text-ink-muted dark:text-night-muted'
              }`}
            >
              <Dices className="h-3.5 w-3.5" />
              学术史无限随机
            </button>
            <button
              type="button"
              disabled={isRunning}
              onClick={() => setMode('specific')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${
                mode === 'specific'
                  ? 'bg-paper-card text-ink shadow-sm dark:bg-night-elevated dark:text-night-text'
                  : 'text-ink-muted dark:text-night-muted'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              指定中外书名
            </button>
          </div>
        )}

        {!hasApiKey ? (
          <div className="rounded-xl border border-amber-700/30 bg-amber-50/70 p-4 dark:bg-amber-950/20">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
              <div>
                <h3 className="text-sm font-semibold text-ink dark:text-night-text">
                  尚未配置 AI 模型 API Key
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                  配置您自己的 OpenAI / DeepSeek / Gemini / Claude API Key 后，即可解锁从**全人类学术史中每日无限随机推送**，不再受限于内置书库（密钥仅保存在设备本地）。
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoSettings();
                  }}
                  className="mt-3 rounded-lg bg-cinnabar px-4 py-2 text-xs font-medium text-paper"
                >
                  前往「设置 / AI 引擎」配置
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleStart} className="space-y-3.5">
            {mode === 'random' ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-paper-border bg-paper-card p-3.5 text-xs leading-relaxed text-ink-muted dark:border-night-border dark:bg-night-surface dark:text-night-muted">
                  不局限于任何固定书单——引擎将随机抽取**古今时代坐标**（先秦/古希腊至21世纪前沿）与**东西方文明传统**，并自动排除您书库中已有的 {existingTitles.length} 部著作，为您邂逅一部绝不重复的经典并即时深度解构。
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-night-muted">
                    限定学科范围（可选，默认全学科随机漫游）
                  </label>
                  <select
                    disabled={isRunning}
                    value={disciplineHint}
                    onChange={(e) => setDisciplineHint(e.target.value as Discipline | '')}
                    className="w-full rounded-xl border border-paper-border bg-paper-card px-3 py-2.5 text-sm text-ink focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
                  >
                    <option value="">全人文社科跨学科随机漫游</option>
                    {ALL_DISCIPLINES.map((d) => (
                      <option key={d} value={d}>
                        仅在「{d}」领域随机邂逅
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-night-muted">
                    学术著作书名（必填）
                  </label>
                  <input
                    type="text"
                    disabled={isRunning}
                    value={bookTitle}
                    onChange={(e) => setBookTitle(e.target.value)}
                    placeholder="例如：规训与惩罚 / 乡土中国 / 梦的解析 / 东方学"
                    className="w-full rounded-xl border border-paper-border bg-paper-card px-3.5 py-2.5 text-sm text-ink focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-night-muted">
                      作者（可选）
                    </label>
                    <input
                      type="text"
                      disabled={isRunning}
                      value={authorHint}
                      onChange={(e) => setAuthorHint(e.target.value)}
                      placeholder="例如：米歇尔·福柯"
                      className="w-full rounded-xl border border-paper-border bg-paper-card px-3 py-2 text-sm text-ink focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-night-muted">
                      学科归属（可选）
                    </label>
                    <select
                      disabled={isRunning}
                      value={disciplineHint}
                      onChange={(e) => setDisciplineHint(e.target.value as Discipline | '')}
                      className="w-full rounded-xl border border-paper-border bg-paper-card px-3 py-2 text-sm text-ink focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
                    >
                      <option value="">由 AI 自动判定</option>
                      {ALL_DISCIPLINES.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            {/* 三阶段管道进度反馈 */}
            {progress && (
              <div className="rounded-xl border border-paper-border bg-paper-card p-4 dark:border-night-border dark:bg-night-surface">
                <div className="flex items-center justify-between text-xs font-semibold text-ink dark:text-night-text">
                  <span className="flex items-center gap-1.5">
                    {progress.percent < 100 ? (
                      <Loader2 className="h-4 w-4 animate-spin text-cinnabar" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    )}
                    {progress.label}
                  </span>
                  <span className="text-cinnabar dark:text-[#D97A66]">{progress.percent}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-paper-warm dark:bg-night-elevated">
                  <div
                    className="h-full rounded-full bg-cinnabar transition-all duration-500"
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                  {progress.detail}
                </p>
                <div className="mt-3 grid grid-cols-5 gap-1 text-[9.5px]">
                  {[
                    { s: 1, t: '1.脉络' },
                    { s: 2, t: '2.逐章' },
                    { s: 3, t: '3.金句' },
                    { s: 4, t: '4.论文上' },
                    { s: 5, t: '5.论文下' },
                  ].map((step) => (
                    <div
                      key={step.s}
                      className={`rounded-md px-1 py-1 text-center ${
                        progress.stage >= step.s
                          ? 'bg-cinnabar/15 font-medium text-cinnabar dark:text-[#D97A66]'
                          : 'bg-paper-warm text-ink-subtle dark:bg-night-elevated'
                      }`}
                    >
                      {step.t}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-ink-subtle dark:text-night-muted">
                当前模型：{aiConfig.model}
              </span>
              <button
                type="submit"
                disabled={isRunning}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cinnabar px-5 py-2.5 text-sm font-medium text-paper transition hover:bg-cinnabar-light disabled:opacity-60"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    正在研读生成…
                  </>
                ) : mode === 'random' ? (
                  <>
                    <Dices className="h-4 w-4" />
                    立即随机邂逅经典
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    启动三阶段生成
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
