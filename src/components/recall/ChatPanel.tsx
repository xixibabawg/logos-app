import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  BookmarkPlus,
  Loader2,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AIConfig, ChatMessage, Monograph } from '../../types';
import { FullTextRagContext, chatWithMonograph } from '../../services/recallAI';

interface ChatPanelProps {
  monograph: Monograph;
  allMonographs: Monograph[];
  aiConfig: AIConfig;
  messages: ChatMessage[];
  fullTextContext?: FullTextRagContext;
  onSaveMessage: (msg: ChatMessage) => Promise<void>;
  onClearHistory: () => Promise<void>;
  onSaveReplyToNote: (content: string) => void;
  onGoSettings: () => void;
}

const QUICK_PROMPTS = [
  '用当代生活中的具体案例，通俗解释本书最难的核心概念',
  '如果站在反对者立场，本书最容易遭到批评的理论软肋是什么？',
  '比较本书与我书库中其他著作在思想史上的共振或分歧',
  '如果要给研究生做 10 分钟口头报告，帮我提炼全书核心论证链条',
];

export const ChatPanel: React.FC<ChatPanelProps> = ({
  monograph,
  allMonographs,
  aiConfig,
  messages,
  fullTextContext,
  onSaveMessage,
  onClearHistory,
  onSaveReplyToNote,
  onGoSettings,
}) => {
  const [mode, setMode] = useState<'book' | 'library'>('book');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const hasApiKey = Boolean(aiConfig.apiKey.trim());

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || sending) return;
    if (!hasApiKey) {
      setError('请先在「设置 / AI 引擎」填写您的 API Key 即可开启学术对话。');
      return;
    }

    setError(null);
    setInput('');
    const userMsg: ChatMessage = {
      id: `chat-u-${Date.now()}`,
      monographId: monograph.id,
      role: 'user',
      content: text,
      mode,
      createdAt: Date.now(),
    };
    await onSaveMessage(userMsg);
    setSending(true);
    try {
      const reply = await chatWithMonograph(
        aiConfig,
        monograph,
        allMonographs,
        [...messages, userMsg],
        text,
        mode,
        fullTextContext
      );
      const assistantMsg: ChatMessage = {
        id: `chat-a-${Date.now()}`,
        monographId: monograph.id,
        role: 'assistant',
        content: reply,
        mode,
        createdAt: Date.now(),
      };
      await onSaveMessage(assistantMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : '对话请求失败，请检查网络或 API 配置。');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* 顶部模式切换 */}
      <div className="flex items-center justify-between border-b border-paper-border px-4 py-2.5 dark:border-night-border">
        <div className="flex rounded-lg bg-paper-warm p-0.5 text-[11px] dark:bg-night-elevated">
          <button
            type="button"
            onClick={() => setMode('book')}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              mode === 'book'
                ? 'bg-paper-card text-ink shadow-sm dark:bg-night-surface dark:text-night-text'
                : 'text-ink-muted dark:text-night-muted'
            }`}
          >
            精读本书
          </button>
          <button
            type="button"
            onClick={() => setMode('library')}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              mode === 'library'
                ? 'bg-paper-card text-cinnabar shadow-sm dark:bg-night-surface dark:text-[#E28A77]'
                : 'text-ink-muted dark:text-night-muted'
            }`}
          >
            跨书库比较 ({allMonographs.length}本)
          </button>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm('确定清空本书的学术对话历史吗？')) {
                onClearHistory();
              }
            }}
            className="inline-flex items-center gap-1 text-[11px] text-ink-subtle hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
            清空
          </button>
        )}
      </div>

      {/* 消息滚动区 */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {!hasApiKey && (
          <div className="rounded-xl border border-amber-700/30 bg-amber-50/70 p-3.5 text-xs dark:bg-amber-950/20">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <div>
                <p className="font-semibold text-ink dark:text-night-text">
                  配置 API Key 后即可与《{monograph.title}》深度对话
                </p>
                <button
                  type="button"
                  onClick={onGoSettings}
                  className="mt-2 rounded-lg bg-cinnabar px-3 py-1 text-[11px] font-medium text-paper"
                >
                  前往配置 AI 引擎
                </button>
              </div>
            </div>
          </div>
        )}

        {messages.length === 0 ? (
          <div className="py-4">
            <div className="mb-4 text-center">
              <Sparkles className="mx-auto h-7 w-7 text-cinnabar/80 dark:text-[#D97A66]" />
              <h3 className="mt-2 font-serif text-base font-bold text-ink dark:text-night-text">
                与《{monograph.title}》展开苏格拉底式对话
              </h3>
              <p className="mt-1 text-xs text-ink-subtle dark:text-night-muted">
                可追问难懂概念、发起反方辩驳，或切换「跨书库比较」让不同思想家同台交锋
              </p>
            </div>
            <div className="space-y-2">
              {QUICK_PROMPTS.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="w-full rounded-xl border border-paper-border bg-paper-card px-3.5 py-2.5 text-left text-xs leading-relaxed text-ink-muted transition hover:border-cinnabar/50 hover:text-ink dark:border-night-border dark:bg-night-surface dark:text-night-muted dark:hover:text-night-text"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-ink text-paper dark:bg-cinnabar dark:text-paper'
                    : 'border border-paper-border bg-paper-card text-ink dark:border-night-border dark:bg-night-surface dark:text-night-text'
                }`}
              >
                {m.role === 'assistant' ? (
                  <div className="academic-prose text-[13.5px]">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap">{m.content}</p>
                )}
              </div>

              {m.role === 'assistant' && (
                <button
                  type="button"
                  onClick={() => onSaveReplyToNote(m.content)}
                  className="mt-1 inline-flex items-center gap-1 px-1 text-[11px] text-ink-subtle hover:text-cinnabar dark:text-night-muted"
                >
                  <BookmarkPlus className="h-3 w-3" />
                  存为本书笔记
                </button>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-ink-subtle dark:text-night-muted">
            <Loader2 className="h-4 w-4 animate-spin text-cinnabar" />
            <span>正在结合全书脉络思考回复…</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* 底部输入框 */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2 border-t border-paper-border bg-paper px-3 py-2.5 dark:border-night-border dark:bg-night pb-safe"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            mode === 'library'
              ? '向书库提问，例如：比较海德格尔与布尔迪厄…'
              : `向《${monograph.title}》提问…`
          }
          className="flex-1 rounded-xl border border-paper-border bg-paper-card px-3.5 py-2.5 text-xs text-ink focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cinnabar text-paper transition hover:bg-cinnabar-light disabled:opacity-50"
          aria-label="发送"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
};
