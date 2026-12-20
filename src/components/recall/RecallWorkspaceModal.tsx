import React, { useState } from 'react';
import {
  Brain,
  Link2,
  MessageSquareText,
  Network,
  X,
} from 'lucide-react';
import {
  AIConfig,
  AggregatedEntity,
  ChatMessage,
  KnowledgeConnection,
  Monograph,
  QuizCard,
  ReadingNote,
  RecallToolTab,
} from '../../types';
import { ChatPanel } from './ChatPanel';
import { ConnectionsPanel } from './ConnectionsPanel';
import { QuizPanel } from './QuizPanel';
import { KnowledgeGraphPanel } from './KnowledgeGraphPanel';
import { FullTextRagContext } from '../../services/recallAI';

interface RecallWorkspaceModalProps {
  initialTab: RecallToolTab;
  monograph: Monograph;
  allMonographs: Monograph[];
  aiConfig: AIConfig;
  chatMessages: ChatMessage[];
  bookEntities: AggregatedEntity[];
  allEntities: AggregatedEntity[];
  allNotes: ReadingNote[];
  quizCards: QuizCard[];
  hasLocalBook: boolean;
  fullTextContext?: FullTextRagContext;
  onReindexLocalBook: () => Promise<void>;
  onSaveChatMessage: (msg: ChatMessage) => Promise<void>;
  onClearChatHistory: () => Promise<void>;
  onSaveReplyToNote: (content: string) => void;
  onSaveFeynmanToNote: (title: string, content: string) => void;
  onAddConnections: (conns: KnowledgeConnection[]) => Promise<void>;
  onUpdateQuizCard: (card: QuizCard) => Promise<void>;
  onAddQuizCards: (cards: QuizCard[]) => Promise<void>;
  onJumpToMonograph: (monographId: string) => void;
  onOpenNote: (note: ReadingNote) => void;
  onCreateNoteForEntity: (entityLabel: string) => void;
  onGenerateBook: (bookTitle: string) => void;
  onGoSettings: () => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

const TABS: {
  key: RecallToolTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'chat', label: '聊天', icon: MessageSquareText },
  { key: 'connections', label: '连接', icon: Link2 },
  { key: 'quiz', label: '测验', icon: Brain },
  { key: 'graph', label: '图谱', icon: Network },
];

export const RecallWorkspaceModal: React.FC<RecallWorkspaceModalProps> = ({
  initialTab,
  monograph,
  allMonographs,
  aiConfig,
  chatMessages,
  bookEntities,
  allEntities,
  allNotes,
  quizCards,
  hasLocalBook,
  fullTextContext,
  onReindexLocalBook,
  onSaveChatMessage,
  onClearChatHistory,
  onSaveReplyToNote,
  onSaveFeynmanToNote,
  onAddConnections,
  onUpdateQuizCard,
  onAddQuizCards,
  onJumpToMonograph,
  onOpenNote,
  onCreateNoteForEntity,
  onGenerateBook,
  onGoSettings,
  onToast,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<RecallToolTab>(initialTab);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-paper text-ink dark:bg-night dark:text-night-text">
      {/* 顶部 Recall 风格药丸切换栏 */}
      <header className="border-b border-paper-border bg-paper/95 px-3 py-2.5 pt-safe backdrop-blur-md dark:border-night-border dark:bg-night/95">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
          <div className="flex flex-1 items-center gap-1 rounded-full border border-paper-border bg-paper-warm p-1 dark:border-night-border dark:bg-night-surface">
            {TABS.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-full py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-ink text-paper shadow-sm dark:bg-night-text dark:text-night'
                      : 'text-ink-muted hover:text-ink dark:text-night-muted dark:hover:text-night-text'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-subtle hover:bg-paper-warm dark:hover:bg-night-elevated"
            aria-label="关闭研学工作台"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* 主面板内容 */}
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col overflow-hidden">
        {activeTab === 'chat' && (
          <ChatPanel
            monograph={monograph}
            allMonographs={allMonographs}
            aiConfig={aiConfig}
            messages={chatMessages}
            fullTextContext={fullTextContext}
            onSaveMessage={onSaveChatMessage}
            onClearHistory={onClearChatHistory}
            onSaveReplyToNote={onSaveReplyToNote}
            onGoSettings={() => {
              onClose();
              onGoSettings();
            }}
          />
        )}

        {activeTab === 'connections' && (
          <ConnectionsPanel
            monograph={monograph}
            allMonographs={allMonographs}
            entities={bookEntities}
            aiConfig={aiConfig}
            hasLocalBook={hasLocalBook}
            onReindexLocalBook={onReindexLocalBook}
            onAddConnections={onAddConnections}
            onJumpToMonograph={(mid) => {
              onClose();
              onJumpToMonograph(mid);
            }}
            onGenerateBook={(bookTitle) => {
              onClose();
              onGenerateBook(bookTitle);
            }}
            onToast={onToast}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizPanel
            monograph={monograph}
            cards={quizCards}
            aiConfig={aiConfig}
            fullTextContext={fullTextContext}
            onUpdateCard={onUpdateQuizCard}
            onAddCards={onAddQuizCards}
            onSaveToNote={(title, content) => {
              onClose();
              onSaveFeynmanToNote(title, content);
            }}
            onToast={onToast}
          />
        )}

        {activeTab === 'graph' && (
          <KnowledgeGraphPanel
            monograph={monograph}
            allMonographs={allMonographs}
            allEntities={allEntities}
            allNotes={allNotes}
            onJumpToMonograph={(mid) => {
              onClose();
              onJumpToMonograph(mid);
            }}
            onOpenNote={(note) => {
              onClose();
              onOpenNote(note);
            }}
            onCreateNoteForEntity={(label) => {
              onClose();
              onCreateNoteForEntity(label);
            }}
            onGenerateBook={(bookTitle) => {
              onClose();
              onGenerateBook(bookTitle);
            }}
          />
        )}
      </div>
    </div>
  );
};
