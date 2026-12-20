import React, { useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Loader2,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AIConfig, Monograph } from '../types';
import { SymposiumResult, runSymposiumDebate } from '../services/recallAI';

interface SymposiumModalProps {
  monographs: Monograph[];
  aiConfig: AIConfig;
  onSaveSymposiumToNote: (monograph: Monograph, title: string, content: string) => void;
  onGoSettings: () => void;
  onClose: () => void;
}

const PRESET_TOPICS = [
  '生成式 AI 时代，人类的“本真存在”与艺术“灵晕”是否正在彻底终结？',
  '社交媒体算法究竟打破了阶层区隔，还是制造了更隐蔽的符号暴力？',
  '当一切知识都能秒级检索，我们今天为什么依然要精读艰深的人文经典？',
  '现代人的普遍焦虑，究竟源于技术异化、阶层焦虑，还是对有限性的逃避？',
];

export const SymposiumModal: React.FC<SymposiumModalProps> = ({
  monographs,
  aiConfig,
  onSaveSymposiumToNote,
  onGoSettings,
  onClose,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    monographs.slice(0, Math.min(3, monographs.length)).map((m) => m.id)
  );
  const [topic, setTopic] = useState(PRESET_TOPICS[0]);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SymposiumResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggleBook = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const handleRun = async () => {
    if (selectedIds.length < 2) {
      setError('请至少选择 2 位书库思想家同台对谈。');
      return;
    }
    if (!topic.trim()) {
      setError('请输入圆桌讨论议题。');
      return;
    }
    if (!aiConfig.apiKey.trim()) {
      setError('请先在「设置 / AI 引擎」配置 API Key。');
      return;
    }
    setError(null);
    setRunning(true);
    try {
      const participants = monographs.filter((m) => selectedIds.includes(m.id));
      const res = await runSymposiumDebate(aiConfig, participants, topic.trim());
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : '圆桌辩论生成失败');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-paper text-ink dark:bg-night dark:text-night-text">
      <header className="flex items-center justify-between border-b border-paper-border px-4 py-3 pt-safe dark:border-night-border">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-cinnabar dark:text-[#E28A77]" />
          <div>
            <h2 className="font-serif text-base font-bold">跨时空思想史圆桌 · Symposium</h2>
            <p className="text-[11px] text-ink-subtle dark:text-night-muted">
              邀请书库中 2~4 位思想家就同一当代议题针锋相对地展开辩论
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-1.5 text-ink-subtle hover:bg-paper-warm dark:hover:bg-night-elevated"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <div className="mx-auto flex-1 w-full max-w-2xl overflow-y-auto px-4 py-4 pb-safe">
        {!result ? (
          <div className="space-y-5">
            {/* 选择受邀思想家 */}
            <div>
              <label className="mb-2 block text-xs font-bold text-ink-muted dark:text-night-muted">
                一、从您的书库中勾选 2~4 位受邀思想家（已选 {selectedIds.length}）
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {monographs.map((m) => {
                  const chosen = selectedIds.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleBook(m.id)}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left transition ${
                        chosen
                          ? 'border-cinnabar bg-cinnabar/10 dark:border-[#D97A66] dark:bg-cinnabar/20'
                          : 'border-paper-border bg-paper-card dark:border-night-border dark:bg-night-surface'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-serif text-sm font-bold text-ink dark:text-night-text">
                          {m.author}
                        </p>
                        <p className="truncate text-[11px] text-ink-subtle dark:text-night-muted">
                          《{m.title}》 · {m.discipline}
                        </p>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          chosen
                            ? 'border-cinnabar bg-cinnabar text-paper'
                            : 'border-paper-border dark:border-night-border'
                        }`}
                      >
                        {chosen && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 议题输入与推荐 */}
            <div>
              <label className="mb-2 block text-xs font-bold text-ink-muted dark:text-night-muted">
                二、设定圆桌讨论议题
              </label>
              <textarea
                rows={3}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="输入任何你关心的哲学、社会、艺术或当代现实问题…"
                className="w-full rounded-xl border border-paper-border bg-paper-card p-3 font-serif text-sm text-ink focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PRESET_TOPICS.map((pt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setTopic(pt)}
                    className="rounded-lg border border-paper-border bg-paper-warm/70 px-2.5 py-1 text-left text-[11px] text-ink-muted hover:border-cinnabar dark:border-night-border dark:bg-night-surface dark:text-night-muted"
                  >
                    {pt.slice(0, 22)}…
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {error}
                {!aiConfig.apiKey.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoSettings();
                    }}
                    className="ml-2 underline"
                  >
                    前往配置
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={running}
              onClick={handleRun}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-cinnabar py-3 text-sm font-medium text-paper shadow-sm transition hover:bg-cinnabar-light disabled:opacity-60"
            >
              {running ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  诸位思想家正在落座展开交锋…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  开启跨时空思想圆桌
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-cinnabar/30 bg-cinnabar-soft/45 p-4 dark:border-[#D97A66]/35 dark:bg-cinnabar/10">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-cinnabar dark:text-[#E28A77]">
                SYMPOSIUM TOPIC · 圆桌议题
              </span>
              <h3 className="mt-1 font-serif text-lg font-bold text-ink dark:text-night-text">
                {result.topic}
              </h3>
              <p className="mt-2 font-serif text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                {result.openingFraming}
              </p>
            </div>

            {/* 思想家交锋轮次 */}
            <div className="space-y-3">
              {result.turns.map((t, idx) => (
                <article
                  key={idx}
                  className="rounded-2xl border border-paper-border bg-paper-card p-4 dark:border-night-border dark:bg-night-surface"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink font-serif text-xs font-bold text-paper dark:bg-cinnabar">
                        {t.speaker.slice(0, 1)}
                      </span>
                      <div>
                        <p className="font-serif text-sm font-bold text-ink dark:text-night-text">
                          {t.speaker}
                        </p>
                        <p className="text-[10px] text-ink-subtle dark:text-night-muted">
                          《{t.bookTitle}》
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-paper-warm px-2.5 py-0.5 text-[10px] font-medium text-ultramarine dark:bg-night-elevated dark:text-blue-300">
                      {t.stanceTag}
                    </span>
                  </div>
                  <p className="font-serif text-[14.5px] leading-[1.85] text-ink/90 dark:text-night-text/90">
                    {t.speech}
                  </p>
                </article>
              ))}
            </div>

            {/* 综合纪要 */}
            <div className="rounded-2xl border border-paper-border bg-paper-warm/80 p-4 dark:border-night-border dark:bg-night-surface">
              <h4 className="font-serif text-sm font-bold text-cinnabar dark:text-[#E28A77]">
                圆桌思想综合纪要
              </h4>
              <p className="mt-2 font-serif text-xs leading-[1.85] text-ink/90 dark:text-night-text/90">
                {result.synthesis}
              </p>
              <p className="mt-3 border-t border-paper-border pt-2.5 font-serif text-xs italic text-ultramarine dark:border-night-border dark:text-blue-300">
                留给你的追问：{result.openQuestion}
              </p>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setResult(null)}
                className="flex-1 rounded-xl border border-paper-border py-2.5 text-xs font-medium text-ink dark:border-night-border dark:text-night-text"
              >
                换一组思想家再辩
              </button>
              <button
                type="button"
                onClick={() => {
                  const hostBook =
                    monographs.find((m) => m.id === selectedIds[0]) || monographs[0];
                  const md = [
                    `> **圆桌议题**：${result.topic}`,
                    '',
                    result.openingFraming,
                    '',
                    ...result.turns.map(
                      (t) => `### ${t.speaker}（《${t.bookTitle}》 · ${t.stanceTag}）\n${t.speech}\n`
                    ),
                    `### 圆桌思想综合纪要\n${result.synthesis}`,
                    '',
                    `> **延伸追问**：${result.openQuestion}`,
                  ].join('\n');
                  onSaveSymposiumToNote(hostBook, `思想圆桌 · ${result.topic.slice(0, 18)}`, md);
                  onClose();
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cinnabar py-2.5 text-xs font-medium text-paper"
              >
                <BookmarkPlus className="h-4 w-4" />
                将纪要存为笔记
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
