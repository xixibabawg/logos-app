import React, { useState } from 'react';
import { Check, Copy, NotebookPen, X } from 'lucide-react';
import { ClassicQuote, Monograph } from '../types';

interface QuoteCardModalProps {
  monograph: Monograph;
  quote: ClassicQuote;
  onClose: () => void;
  onSaveToNote: (quote: ClassicQuote) => void;
}

export const QuoteCardModal: React.FC<QuoteCardModalProps> = ({
  monograph,
  quote,
  onClose,
  onSaveToNote,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = `「${quote.text}」\n${quote.originalText ? `${quote.originalText}\n` : ''}—— ${monograph.author}《${monograph.title}》（${quote.chapter}）\n摘自「格致 · Logos」`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-paper-border bg-paper shadow-2xl dark:border-night-border dark:bg-night">
        <div className="flex items-center justify-between border-b border-paper-border px-4 py-3 dark:border-night-border">
          <span className="text-xs font-semibold tracking-wider text-ink-muted dark:text-night-muted">
            原典金句卡片
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-ink-subtle hover:bg-paper-warm dark:hover:bg-night-elevated"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 纸质书摘卡片视觉 */}
        <div className="p-5">
          <div className="rounded-xl border border-cinnabar/25 bg-[#FAF6EE] p-6 text-[#1C1B19] shadow-inner dark:border-[#D97A66]/30 dark:bg-[#1E1D1A] dark:text-[#EAE5DA]">
            <div className="mb-4 flex items-center justify-between text-[11px] tracking-[0.2em] text-cinnabar dark:text-[#D97A66]">
              <span>格致 · LOGOS</span>
              <span>{monograph.discipline}</span>
            </div>
            <p className="font-serif text-lg font-medium leading-[1.9] tracking-wide">
              “{quote.text}”
            </p>
            {quote.originalText && (
              <p className="mt-3 font-display text-sm italic leading-relaxed opacity-75">
                {quote.originalText}
              </p>
            )}
            <div className="mt-6 border-t border-current/15 pt-3.5 text-right">
              <p className="font-serif text-sm font-semibold">
                —— {monograph.author}《{monograph.title}》
              </p>
              <p className="mt-0.5 text-[11px] opacity-70">{quote.chapter}</p>
            </div>
          </div>

          <div className="mt-4 flex gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-paper-border bg-paper-card py-2.5 text-xs font-medium text-ink dark:border-night-border dark:bg-night-surface dark:text-night-text"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              {copied ? '已复制引文' : '复制规范引文'}
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveToNote(quote);
                onClose();
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cinnabar py-2.5 text-xs font-medium text-paper"
            >
              <NotebookPen className="h-4 w-4" />
              收藏至笔记
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
