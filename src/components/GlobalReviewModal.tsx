import React, { useMemo, useState } from 'react';
import { Brain, CheckCircle2, X, XCircle } from 'lucide-react';
import { Monograph, QuizCard } from '../types';
import { applySm2Review } from '../services/knowledgeGraph';

interface GlobalReviewModalProps {
  dueCards: QuizCard[];
  monographs: Monograph[];
  onUpdateCard: (card: QuizCard) => Promise<void>;
  onClose: () => void;
}

export const GlobalReviewModal: React.FC<GlobalReviewModalProps> = ({
  dueCards,
  monographs,
  onUpdateCard,
  onClose,
}) => {
  const [queue] = useState<QuizCard[]>(dueCards);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [doneCount, setDoneCount] = useState(0);

  const bookMap = useMemo(
    () => new Map(monographs.map((m) => [m.id, m])),
    [monographs]
  );

  const current = queue[idx] || null;
  const book = current ? bookMap.get(current.monographId) : null;

  const handleRate = async (rating: 'again' | 'good' | 'easy') => {
    if (!current) return;
    await onUpdateCard(applySm2Review(current, rating));
    setDoneCount((c) => c + 1);
    setSelected(null);
    setIdx((i) => i + 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-paper-border bg-paper p-5 shadow-2xl dark:border-night-border dark:bg-night sm:rounded-2xl pb-safe">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-cinnabar dark:text-[#E28A77]" />
            <div>
              <h2 className="font-serif text-base font-bold text-ink dark:text-night-text">
                今日跨书记忆复习中枢
              </h2>
              <p className="text-[11px] text-ink-subtle dark:text-night-muted">
                已完成 {doneCount} / {queue.length} 题 · 让遗忘曲线更平缓
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-subtle hover:bg-paper-warm dark:hover:bg-night-elevated"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!current ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h3 className="mt-3 font-serif text-lg font-bold text-ink dark:text-night-text">
              今日跨书复习已全部完成！
            </h3>
            <p className="mt-1 text-xs text-ink-subtle dark:text-night-muted">
              系统已根据 SM-2 记忆算法为您自动排期下次巩固时间。
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-xl bg-cinnabar px-6 py-2.5 text-xs font-medium text-paper"
            >
              返回今日精读
            </button>
          </div>
        ) : (
          <div>
            <div className="mb-3 flex items-center justify-between text-[11px]">
              <span className="font-medium text-cinnabar dark:text-[#E28A77]">
                《{book?.title || '经典著作'}》 · #{current.conceptTag}
              </span>
              <span className="text-ink-subtle">
                {idx + 1} / {queue.length}
              </span>
            </div>

            <h3 className="font-serif text-[15px] font-bold leading-relaxed text-ink dark:text-night-text">
              {current.question}
            </h3>

            <div className="mt-4 space-y-2">
              {current.options.map((opt, oIdx) => {
                const answered = selected !== null;
                const isCorrect = oIdx === current.correctIndex;
                const isChosen = selected === oIdx;
                let cls =
                  'border-paper-border bg-paper-card text-ink dark:border-night-border dark:bg-night-surface dark:text-night-text';
                if (answered) {
                  if (isCorrect) {
                    cls =
                      'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-200';
                  } else if (isChosen) {
                    cls =
                      'border-red-500 bg-red-50 text-red-900 dark:border-red-600 dark:bg-red-950/40 dark:text-red-200';
                  } else {
                    cls = 'opacity-50 border-paper-border dark:border-night-border';
                  }
                }
                return (
                  <button
                    key={oIdx}
                    type="button"
                    disabled={answered}
                    onClick={() => setSelected(oIdx)}
                    className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left text-xs leading-relaxed ${cls}`}
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current/30 text-[10px] font-bold">
                      {String.fromCharCode(65 + oIdx)}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {answered && isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                    {answered && isChosen && !isCorrect && <XCircle className="h-4 w-4 text-red-600" />}
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div className="mt-4 space-y-3 border-t border-paper-border pt-3.5 dark:border-night-border">
                <p className="rounded-xl bg-paper-warm/80 p-3 text-xs leading-relaxed text-ink/90 dark:bg-night-elevated/80 dark:text-night-text/90">
                  <strong className="text-cinnabar dark:text-[#E28A77]">解析：</strong>
                  {current.explanation}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRate('again')}
                    className="rounded-xl border border-red-300 bg-red-50 py-2 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                  >
                    生疏 · 1天
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate('good')}
                    className="rounded-xl border border-amber-300 bg-amber-50 py-2 text-xs font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300"
                  >
                    模糊 · 3天
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate('easy')}
                    className="rounded-xl border border-emerald-400 bg-emerald-50 py-2 text-xs font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                  >
                    掌握 · 7天+
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
