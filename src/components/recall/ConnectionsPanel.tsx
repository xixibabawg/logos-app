import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Database,
  ExternalLink,
  Lightbulb,
  Link2,
  Loader2,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import {
  AIConfig,
  AggregatedEntity,
  EntityKind,
  KnowledgeConnection,
  Monograph,
} from '../../types';
import { discoverMoreConnectionsWithAI } from '../../services/recallAI';
import { buildExternalAcademicLinks } from '../../services/wikiLookup';

interface ConnectionsPanelProps {
  monograph: Monograph;
  allMonographs: Monograph[];
  entities: AggregatedEntity[];
  aiConfig: AIConfig;
  hasLocalBook: boolean;
  onReindexLocalBook: () => Promise<void>;
  onAddConnections: (conns: KnowledgeConnection[]) => Promise<void>;
  onJumpToMonograph: (monographId: string) => void;
  onGenerateBook: (bookTitle: string) => void;
  onToast: (msg: string) => void;
}

export const ConnectionsPanel: React.FC<ConnectionsPanelProps> = ({
  monograph,
  allMonographs,
  entities,
  aiConfig,
  hasLocalBook,
  onReindexLocalBook,
  onAddConnections,
  onJumpToMonograph,
  onGenerateBook,
  onToast,
}) => {
  const [selectedEntity, setSelectedEntity] = useState<AggregatedEntity | null>(null);
  const [discovering, setDiscovering] = useState(false);
  const [reindexing, setReindexing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredEntities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return entities;
    return entities.filter((e) => e.label.toLowerCase().includes(q));
  }, [entities, searchQuery]);

  const grouped = useMemo(() => {
    const concepts = filteredEntities.filter((e) => e.kind === 'concept');
    const persons = filteredEntities.filter((e) => e.kind === 'person');
    const books = filteredEntities.filter((e) => e.kind === 'book');
    return { concepts, persons, books };
  }, [filteredEntities]);

  const titleToMonograph = useMemo(
    () => new Map(allMonographs.map((m) => [m.title.trim(), m])),
    [allMonographs]
  );

  const handleDiscoverMore = async () => {
    if (!aiConfig.apiKey.trim()) {
      onToast('请先在「设置 / AI 引擎」配置 API Key 以挖掘更多隐藏连接');
      return;
    }
    setDiscovering(true);
    try {
      const conns = await discoverMoreConnectionsWithAI(aiConfig, monograph, allMonographs);
      await onAddConnections(conns);
      onToast(`已通过 AI 新发现 ${conns.length} 条思想史深度连接`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : '挖掘深度连接失败');
    } finally {
      setDiscovering(false);
    }
  };

  const renderBadgeGroup = (
    title: string,
    kind: EntityKind,
    items: AggregatedEntity[],
    Icon: React.ComponentType<{ className?: string }>
  ) => {
    if (items.length === 0) return null;
    return (
      <div>
        <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink-muted dark:text-night-muted">
          <Icon className="h-3.5 w-3.5 text-cinnabar dark:text-[#D97A66]" />
          <span>{title}</span>
          <span className="text-[11px] opacity-60">({items.length})</span>
        </h4>
        <div className="flex flex-wrap gap-2">
          {items.map((item) => {
            const isSelected = selectedEntity?.key === item.key;
            const isCrossBook = item.count >= 2;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSelectedEntity(isSelected ? null : item)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
                  isSelected
                    ? 'border-cinnabar bg-cinnabar text-paper shadow-sm'
                    : isCrossBook
                      ? 'border-cinnabar/45 bg-cinnabar/10 text-ink hover:border-cinnabar dark:border-[#D97A66]/50 dark:bg-cinnabar/20 dark:text-night-text'
                      : 'border-paper-border bg-paper-card text-ink-muted hover:border-ink-subtle dark:border-night-border dark:bg-night-surface dark:text-night-text/85'
                }`}
              >
                <span className="font-medium">
                  {kind === 'book' ? `《${item.label}》` : item.label}
                </span>
                <span
                  className={`flex h-4 min-w-[16px] items-center justify-center rounded-full px-1.5 text-[10px] font-semibold ${
                    isSelected
                      ? 'bg-paper/20 text-paper'
                      : isCrossBook
                        ? 'bg-cinnabar text-paper'
                        : 'bg-paper-warm text-ink-subtle dark:bg-night-elevated dark:text-night-muted'
                  }`}
                >
                  {item.totalMentions && item.totalMentions > 1
                    ? `${item.totalMentions}次`
                    : item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-4 pb-safe">
      {/* 顶部栏 */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <Link2 className="h-4 w-4 text-cinnabar dark:text-[#D97A66]" />
            <h3 className="font-serif text-base font-bold text-ink dark:text-night-text">
              跨著作连接 · {entities.length}
            </h3>
          </div>
          <p className="mt-0.5 text-[11px] text-ink-subtle dark:text-night-muted">
            带红标数字表示在书库多部著作中共现；在笔记中输入 <code className="rounded bg-paper-warm px-1 dark:bg-night-elevated">[[概念]]</code> 可自动建链
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {hasLocalBook && (
            <button
              type="button"
              disabled={reindexing}
              onClick={async () => {
                setReindexing(true);
                try {
                  await onReindexLocalBook();
                } finally {
                  setReindexing(false);
                }
              }}
              className="inline-flex items-center gap-1 rounded-full border border-ultramarine/40 bg-ultramarine/10 px-2.5 py-1.5 text-[11px] font-medium text-ultramarine disabled:opacity-60 dark:border-blue-400/40 dark:bg-ultramarine/20 dark:text-blue-300"
              title="重新扫描已上传的原著全文，挖掘全部人物与引书"
            >
              {reindexing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Database className="h-3.5 w-3.5" />
              )}
              索引原著
            </button>
          )}
          <button
            type="button"
            disabled={discovering}
            onClick={handleDiscoverMore}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-paper-border bg-paper-card px-3 py-1.5 text-xs font-medium text-ink transition hover:border-cinnabar hover:text-cinnabar disabled:opacity-60 dark:border-night-border dark:bg-night-surface dark:text-night-text"
          >
            {discovering ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-cinnabar" />
            )}
            AI 挖掘
          </button>
        </div>
      </div>

      {/* 连接内快速搜索（适合《管锥编》等上百条引书/人物的巨著） */}
      {entities.length > 12 && (
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`在 ${entities.length} 条人物、典籍与概念中快速检索…`}
            className="w-full rounded-xl border border-paper-border bg-paper-card py-2 pl-8 pr-3 text-xs text-ink placeholder:text-ink-subtle focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
          />
        </div>
      )}

      {/* 选中实体的跨书库详情展开卡 */}
      {selectedEntity && (
        <div className="mb-5 rounded-2xl border border-cinnabar/35 bg-cinnabar-soft/50 p-4 dark:border-[#D97A66]/35 dark:bg-cinnabar/10">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-serif text-sm font-bold text-ink dark:text-night-text">
              {selectedEntity.kind === 'book'
                ? `《${selectedEntity.label}》`
                : selectedEntity.label}{' '}
              <span className="text-xs font-normal text-cinnabar dark:text-[#E28A77]">
                （关联 {selectedEntity.count} 部著作）
              </span>
            </h4>
            {selectedEntity.kind === 'book' && !titleToMonograph.has(selectedEntity.label) && (
              <button
                type="button"
                onClick={() => onGenerateBook(selectedEntity.label)}
                className="inline-flex items-center gap-1 rounded-lg bg-cinnabar px-2.5 py-1 text-[11px] font-medium text-paper"
              >
                <Sparkles className="h-3 w-3" />
                AI 精读此书
              </button>
            )}
          </div>

          <div className="mt-3 space-y-2">
            {selectedEntity.relationNotes.map((rn, idx) => (
              <div
                key={idx}
                onClick={() => onJumpToMonograph(rn.monographId)}
                className="flex cursor-pointer items-start justify-between gap-2 rounded-xl border border-paper-border bg-paper-card p-3 transition hover:border-cinnabar/50 dark:border-night-border dark:bg-night-surface"
              >
                <div className="min-w-0">
                  <p className="font-serif text-xs font-bold text-ink dark:text-night-text">
                    《{rn.monographTitle}》
                    {rn.monographId === monograph.id && (
                      <span className="ml-1.5 text-[10px] font-normal text-ink-subtle">（当前）</span>
                    )}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink-muted dark:text-night-muted">
                    {rn.note}
                  </p>
                </div>
                {rn.monographId !== monograph.id && (
                  <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-cinnabar" />
                )}
              </div>
            ))}
          </div>

          {/* 外部权威百科传送门 */}
          {(() => {
            const ext = buildExternalAcademicLinks(selectedEntity.label);
            return (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-cinnabar/20 pt-3">
                <a
                  href={ext.wikipedia}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-paper-border bg-paper-card px-2.5 py-1 text-[11px] font-medium text-ink dark:border-night-border dark:bg-night-surface dark:text-night-text"
                >
                  维基百科 <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
                <a
                  href={ext.google}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-paper-border bg-paper-card px-2.5 py-1 text-[11px] font-medium text-ink dark:border-night-border dark:bg-night-surface dark:text-night-text"
                >
                  Google <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
                <a
                  href={ext.scholar}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-paper-border bg-paper-card px-2.5 py-1 text-[11px] font-medium text-ultramarine dark:border-night-border dark:bg-night-surface dark:text-blue-300"
                >
                  Google 学术 <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
                <a
                  href={ext.sep}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-paper-border bg-paper-card px-2.5 py-1 text-[11px] font-medium text-cinnabar dark:border-night-border dark:bg-night-surface dark:text-[#E28A77]"
                >
                  斯坦福哲学百科 <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              </div>
            );
          })()}
        </div>
      )}

      {/* 分组实体徽章 */}
      <div className="space-y-5">
        {renderBadgeGroup('核心概念与议题', 'concept', grouped.concepts, Lightbulb)}
        {renderBadgeGroup('关联思想家与人物', 'person', grouped.persons, User)}
        {renderBadgeGroup('对话与延伸著作', 'book', grouped.books, BookOpen)}
      </div>
    </div>
  );
};
