import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Sparkles, X } from 'lucide-react';
import {
  AIConfig,
  ALL_DISCIPLINES,
  CanonEntry,
  Discipline,
  Monograph,
  PipelineProgress,
} from '../types';
import { generateMonographWithPipeline } from '../services/aiPipeline';

interface GenerateModalProps {
  aiConfig: AIConfig;
  preset?: Partial<CanonEntry>;
  onClose: () => void;
  onSuccess: (monograph: Monograph) => void;
  onGoSettings: () => void;
}

export const GenerateModal: React.FC<GenerateModalProps> = ({
  aiConfig,
  preset,
  onClose,
  onSuccess,
  onGoSettings,
}) => {
  const [bookTitle, setBookTitle] = useState(preset?.title || '');
  const [authorHint, setAuthorHint] = useState(preset?.author || '');
  const [disciplineHint, setDisciplineHint] = useState<Discipline | ''>(preset?.discipline || '');
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<PipelineProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hasApiKey = Boolean(aiConfig.apiKey.trim());

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle.trim()) {
      setError('请输入目标学术著作书名。');
      return;
    }
    setError(null);
    setIsRunning(true);
    try {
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
            <Sparkles className="h-5 w-5 text-cinnabar dark:text-[#D97A66]" />
            <h2 className="font-serif text-lg font-bold text-ink dark:text-night-text">
              AI 学术研读引擎 · 生成新著作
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

        {!hasApiKey ? (
          <div className="rounded-xl border border-amber-700/30 bg-amber-50/70 p-4 dark:bg-amber-950/20">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
              <div>
                <h3 className="text-sm font-semibold text-ink dark:text-night-text">
                  尚未配置 AI 模型 API Key
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                  「格致 · Logos」采用本地 BYOK（自带密钥）模式，支持 OpenAI、DeepSeek、Gemini、Claude 等主流接口，密钥仅保存在您的设备本地。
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
                <div className="mt-3 grid grid-cols-3 gap-1.5 text-[10px]">
                  {[
                    { s: 1, t: '1. 元信息与脉络' },
                    { s: 2, t: '2. 逐章与概念' },
                    { s: 3, t: '3. 期刊长文解读' },
                  ].map((step) => (
                    <div
                      key={step.s}
                      className={`rounded-md px-2 py-1 text-center ${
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
                当前模型：{aiConfig.model}（三阶段链式深度生成）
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
