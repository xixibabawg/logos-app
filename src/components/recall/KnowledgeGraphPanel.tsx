import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Maximize2,
  NotebookPen,
  Plus,
  Sparkles,
} from 'lucide-react';
import { AggregatedEntity, Monograph, ReadingNote } from '../../types';
import { GraphNode, buildKnowledgeGraphData } from '../../services/knowledgeGraph';
import {
  WikiSummary,
  buildExternalAcademicLinks,
  fetchWikiSummary,
} from '../../services/wikiLookup';
import { BookCoverArt } from '../visuals/BookCoverArt';
import { ScholarPortrait } from '../visuals/ScholarPortrait';

interface KnowledgeGraphPanelProps {
  monograph: Monograph;
  allMonographs: Monograph[];
  allEntities: AggregatedEntity[];
  allNotes: ReadingNote[];
  onJumpToMonograph: (monographId: string) => void;
  onOpenNote: (note: ReadingNote) => void;
  onCreateNoteForEntity: (entityLabel: string) => void;
  onGenerateBook: (bookTitle: string) => void;
}

const NODE_COLORS: Record<GraphNode['nodeType'], string> = {
  monograph: '#8C3B2B',
  person: '#2B4C7E',
  concept: '#5F7161',
  book: '#B07D3B',
};

const NODE_LABELS: Record<GraphNode['nodeType'], string> = {
  monograph: '书库著作',
  person: '思想家',
  concept: '核心概念',
  book: '延伸典籍',
};

function getTouchDistance(t1: React.Touch, t2: React.Touch): number {
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.hypot(dx, dy);
}

export const KnowledgeGraphPanel: React.FC<KnowledgeGraphPanelProps> = ({
  monograph,
  allMonographs,
  allEntities,
  allNotes,
  onJumpToMonograph,
  onOpenNote,
  onCreateNoteForEntity,
  onGenerateBook,
}) => {
  const [scope, setScope] = useState<'book' | 'library'>('library');
  const [denseMode, setDenseMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(`m:${monograph.id}`);
  const [portalExpanded, setPortalExpanded] = useState(true);
  const [wikiData, setWikiData] = useState<WikiSummary | null>(null);
  const [wikiLoading, setWikiLoading] = useState(false);

  const gestureRef = useRef<{
    mode: 'none' | 'pan' | 'pinch';
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    startDist: number;
    startZoom: number;
    moved: boolean;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    startDist: 0,
    startZoom: 1,
    moved: false,
  });

  const { nodes, edges } = useMemo(
    () =>
      buildKnowledgeGraphData(
        allMonographs,
        allEntities,
        scope === 'book' ? monograph.id : null,
        denseMode
      ),
    [allMonographs, allEntities, scope, monograph.id, denseMode]
  );

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const bookById = useMemo(() => new Map(allMonographs.map((m) => [m.id, m])), [allMonographs]);
  const titleSet = useMemo(() => new Set(allMonographs.map((m) => m.title.trim())), [allMonographs]);

  const selectedNode = selectedNodeId ? nodeById.get(selectedNodeId) || null : null;
  const cleanTerm = selectedNode ? selectedNode.label.replace(/[《》]/g, '').trim() : '';

  const connectedNodeIds = useMemo(() => {
    if (!selectedNodeId) return new Set<string>();
    const set = new Set<string>([selectedNodeId]);
    edges.forEach((e) => {
      if (e.source === selectedNodeId) set.add(e.target);
      if (e.target === selectedNodeId) set.add(e.source);
    });
    return set;
  }, [selectedNodeId, edges]);

  const relatedEntity = useMemo(() => {
    if (!selectedNode || selectedNode.nodeType === 'monograph') return null;
    return allEntities.find((e) => e.key === selectedNode.id) || null;
  }, [selectedNode, allEntities]);

  const selectedMonograph = useMemo(() => {
    if (!selectedNode || selectedNode.nodeType !== 'monograph' || !selectedNode.monographId) {
      return null;
    }
    return bookById.get(selectedNode.monographId) || null;
  }, [selectedNode, bookById]);

  // 检索与当前节点相关的所有笔记（标题/正文/引文/标签/所属著作匹配）
  const matchingNotes = useMemo(() => {
    if (!cleanTerm) return [];
    const lower = cleanTerm.toLowerCase();
    return allNotes
      .filter((n) => {
        if (selectedMonograph && n.monographId === selectedMonograph.id) return true;
        return (
          n.title.toLowerCase().includes(lower) ||
          n.content.toLowerCase().includes(lower) ||
          (n.quoteRef && n.quoteRef.toLowerCase().includes(lower)) ||
          n.tags.some((t) => t.toLowerCase().includes(lower)) ||
          n.monographAuthor.toLowerCase().includes(lower)
        );
      })
      .slice(0, 8);
  }, [allNotes, cleanTerm, selectedMonograph]);

  // 异步拉取维基百科缩略图与权威简介
  useEffect(() => {
    if (!cleanTerm) {
      setWikiData(null);
      return;
    }
    let cancelled = false;
    setWikiLoading(true);
    fetchWikiSummary(cleanTerm)
      .then((res) => {
        if (!cancelled) setWikiData(res);
      })
      .finally(() => {
        if (!cancelled) setWikiLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [cleanTerm]);

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // ============== 移动端双指捏合缩放 + 单指拖拽 ==============
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      gestureRef.current = {
        mode: 'pinch',
        startX: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        startY: (e.touches[0].clientY + e.touches[1].clientY) / 2,
        startPanX: pan.x,
        startPanY: pan.y,
        startDist: dist,
        startZoom: zoom,
        moved: true,
      };
    } else if (e.touches.length === 1) {
      gestureRef.current = {
        mode: 'pan',
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        startPanX: pan.x,
        startPanY: pan.y,
        startDist: 0,
        startZoom: zoom,
        moved: false,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (g.mode === 'pinch' && e.touches.length === 2) {
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      if (g.startDist > 0) {
        const nextZoom = Math.min(2.6, Math.max(0.55, g.startZoom * (dist / g.startDist)));
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        setZoom(nextZoom);
        setPan({
          x: g.startPanX + (midX - g.startX),
          y: g.startPanY + (midY - g.startY),
        });
      }
    } else if (g.mode === 'pan' && e.touches.length === 1) {
      const dx = e.touches[0].clientX - g.startX;
      const dy = e.touches[0].clientY - g.startY;
      if (Math.hypot(dx, dy) > 5) g.moved = true;
      setPan({ x: g.startPanX + dx, y: g.startPanY + dy });
    }
  };

  const handleTouchEnd = () => {
    gestureRef.current.mode = 'none';
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    gestureRef.current = {
      mode: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      startDist: 0,
      startZoom: zoom,
      moved: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (g.mode !== 'pan') return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (Math.hypot(dx, dy) > 5) g.moved = true;
    setPan({ x: g.startPanX + dx, y: g.startPanY + dy });
  };

  const handleMouseUp = () => {
    gestureRef.current.mode = 'none';
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom((z) => Math.min(2.6, Math.max(0.55, +(z * factor).toFixed(3))));
  };

  const externalLinks = cleanTerm ? buildExternalAcademicLinks(cleanTerm) : null;

  return (
    <div className="flex h-full flex-col">
      {/* 顶部切换与高密/复位 */}
      <div className="flex items-center justify-between border-b border-paper-border px-4 py-2.5 dark:border-night-border">
        <div className="flex rounded-lg bg-paper-warm p-0.5 text-[11px] dark:bg-night-elevated">
          <button
            type="button"
            onClick={() => {
              setScope('library');
              resetView();
            }}
            className={`rounded-md px-2.5 py-1 font-medium ${
              scope === 'library'
                ? 'bg-paper-card text-cinnabar shadow-sm dark:bg-night-surface dark:text-[#E28A77]'
                : 'text-ink-muted dark:text-night-muted'
            }`}
          >
            全书库星丛图谱
          </button>
          <button
            type="button"
            onClick={() => {
              setScope('book');
              resetView();
            }}
            className={`rounded-md px-2.5 py-1 font-medium ${
              scope === 'book'
                ? 'bg-paper-card text-ink shadow-sm dark:bg-night-surface dark:text-night-text'
                : 'text-ink-muted dark:text-night-muted'
            }`}
          >
            本书局部图谱
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDenseMode((v) => !v)}
            className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
              denseMode
                ? 'border-cinnabar bg-cinnabar/15 text-cinnabar dark:text-[#E28A77]'
                : 'border-paper-border text-ink-muted dark:border-night-border dark:text-night-muted'
            }`}
          >
            {denseMode ? `全景 (${nodes.length})` : '高密'}
          </button>
          <button
            type="button"
            onClick={resetView}
            className="inline-flex items-center gap-1 rounded-lg border border-paper-border px-2 py-1 text-[11px] text-ink-muted hover:text-ink dark:border-night-border dark:text-night-muted"
            title="复位图谱视角"
          >
            <Maximize2 className="h-3 w-3" />
            <span>{Math.round(zoom * 100)}%</span>
          </button>
        </div>
      </div>

      {/* 图例与手势提示 */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-[10px] text-ink-subtle dark:text-night-muted">
        <div className="flex flex-wrap items-center gap-3">
          {(Object.keys(NODE_COLORS) as GraphNode['nodeType'][]).map((t) => (
            <span key={t} className="inline-flex items-center gap-1">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: NODE_COLORS[t] }}
              />
              {NODE_LABELS[t]}
            </span>
          ))}
        </div>
        <span className="opacity-75">点击节点打开词条传送门 · 双指缩放</span>
      </div>

      {/* 原生手势交互画布 */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onDoubleClick={resetView}
        className="relative flex-1 cursor-grab overflow-hidden bg-paper-warm/40 active:cursor-grabbing dark:bg-night-surface/50"
        style={{ touchAction: 'none' }}
      >
        <svg
          viewBox="0 0 600 460"
          className="h-full w-full min-h-[240px] select-none"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: 'center center',
            willChange: 'transform',
          }}
        >
          {edges.map((edge, idx) => {
            const s = nodeById.get(edge.source);
            const t = nodeById.get(edge.target);
            if (!s || !t) return null;
            const highlighted =
              !selectedNodeId ||
              edge.source === selectedNodeId ||
              edge.target === selectedNodeId;
            return (
              <line
                key={idx}
                x1={s.x}
                y1={s.y}
                x2={t.x}
                y2={t.y}
                stroke={highlighted ? '#8C3B2B' : '#9E9689'}
                strokeOpacity={highlighted ? 0.55 : 0.18}
                strokeWidth={highlighted ? 1.6 : 1}
              />
            );
          })}

          {nodes.map((node) => {
            const isSelected = node.id === selectedNodeId;
            const isDimmed = selectedNodeId && !connectedNodeIds.has(node.id);
            const r = node.nodeType === 'monograph' ? 14 : 6 + node.weight * 2.2;
            const fill = NODE_COLORS[node.nodeType];

            return (
              <g
                key={node.id}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!gestureRef.current.moved) {
                    setSelectedNodeId(node.id);
                    setPortalExpanded(true);
                  }
                }}
                className="cursor-pointer"
                style={{ opacity: isDimmed ? 0.25 : 1 }}
              >
                {isSelected && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={r + 5}
                    fill="none"
                    stroke={fill}
                    strokeWidth={2}
                    strokeOpacity={0.55}
                  />
                )}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={r}
                  fill={fill}
                  stroke="#F9F7F2"
                  strokeWidth={1.5}
                />
                <text
                  x={node.x}
                  y={node.y + r + 13}
                  textAnchor="middle"
                  className="fill-ink dark:fill-night-text"
                  style={{
                    fontSize: node.nodeType === 'monograph' ? '11.5px' : '9.5px',
                    fontWeight: node.nodeType === 'monograph' || isSelected ? 700 : 500,
                    fontFamily: '"Noto Serif SC", serif',
                  }}
                >
                  {node.label.length > 10 ? `${node.label.slice(0, 9)}…` : node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* 世界级节点多维词条传送门（Node Portal Sheet） */}
      {selectedNode && (
        <div
          className={`flex flex-col border-t border-paper-border bg-paper-card shadow-[0_-6px_24px_rgba(0,0,0,0.08)] transition-all dark:border-night-border dark:bg-night-surface pb-safe ${
            portalExpanded ? 'max-h-[54vh]' : 'max-h-[84px]'
          }`}
        >
          {/* 头部：缩略图 + 词条名 + 展开/收起 */}
          <div
            onClick={() => setPortalExpanded((v) => !v)}
            className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              {/* 词条缩略图：维基真实图 > 书封 > 学者肖像 > 徽章 */}
              {wikiData?.thumbnailUrl ? (
                <img
                  src={wikiData.thumbnailUrl}
                  alt={cleanTerm}
                  className="h-12 w-12 shrink-0 rounded-xl border border-paper-border object-cover object-top shadow-sm dark:border-night-border"
                />
              ) : selectedMonograph ? (
                <div className="scale-75 -mx-2 -my-4">
                  <BookCoverArt
                    title={selectedMonograph.title}
                    author={selectedMonograph.author}
                    publishYear={selectedMonograph.publishYear}
                    discipline={selectedMonograph.discipline}
                    accent={selectedMonograph.coverAccent}
                    size="sm"
                  />
                </div>
              ) : selectedNode.nodeType === 'person' ? (
                <ScholarPortrait author={cleanTerm} size="sm" />
              ) : (
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-serif text-base font-bold text-paper shadow-sm"
                  style={{ backgroundColor: NODE_COLORS[selectedNode.nodeType] }}
                >
                  {cleanTerm.slice(0, 1)}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className="rounded px-1.5 py-0.5 text-[9px] font-bold text-paper"
                    style={{ backgroundColor: NODE_COLORS[selectedNode.nodeType] }}
                  >
                    {NODE_LABELS[selectedNode.nodeType]}
                  </span>
                  {relatedEntity && (
                    <span className="text-[10px] text-ink-subtle dark:text-night-muted">
                      关联 {relatedEntity.count} 书
                      {relatedEntity.totalMentions ? ` · 原著 ${relatedEntity.totalMentions} 次` : ''}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate font-serif text-sm font-bold text-ink dark:text-night-text">
                  {selectedNode.label}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="rounded-lg p-1.5 text-ink-subtle hover:bg-paper-warm dark:hover:bg-night-elevated"
              aria-label={portalExpanded ? '收起词条' : '展开词条'}
            >
              {portalExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </button>
          </div>

          {/* 展开区：百科简介 + 精读归档 + 相关笔记 + 外部权威传送门 */}
          {portalExpanded && (
            <div className="flex-1 space-y-3.5 overflow-y-auto border-t border-paper-border/70 px-4 py-3 dark:border-night-border">
              {/* 1. 实时百科简介卡片 */}
              <div className="rounded-xl bg-paper-warm/70 p-3 text-xs leading-relaxed text-ink/90 dark:bg-night-elevated/70 dark:text-night-text/90">
                {wikiLoading ? (
                  <div className="flex items-center gap-1.5 text-ink-subtle">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    正在检索权威百科词条…
                  </div>
                ) : wikiData?.extract ? (
                  <p className="line-clamp-3 font-serif">{wikiData.extract}</p>
                ) : selectedMonograph ? (
                  <p className="line-clamp-3 font-serif">{selectedMonograph.thesisStatement}</p>
                ) : relatedEntity?.relationNotes[0] ? (
                  <p className="line-clamp-3 font-serif">{relatedEntity.relationNotes[0].note}</p>
                ) : (
                  <p className="text-ink-subtle">点击下方外部权威传送门即可查阅完整百科资料。</p>
                )}
              </div>

              {/* 2. 外部权威学术传送门（维基百科 / Google / Google 学术 / 斯坦福哲学百科） */}
              {externalLinks && (
                <div>
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-subtle dark:text-night-muted">
                    外部权威百科与学术检索
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    <a
                      href={wikiData?.pageUrl || externalLinks.wikipedia}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1 rounded-lg border border-paper-border bg-paper py-1.5 text-[11px] font-medium text-ink hover:border-cinnabar dark:border-night-border dark:bg-night dark:text-night-text"
                    >
                      维基百科
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                    <a
                      href={externalLinks.google}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1 rounded-lg border border-paper-border bg-paper py-1.5 text-[11px] font-medium text-ink hover:border-cinnabar dark:border-night-border dark:bg-night dark:text-night-text"
                    >
                      Google 搜索
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                    <a
                      href={externalLinks.scholar}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1 rounded-lg border border-paper-border bg-paper py-1.5 text-[11px] font-medium text-ultramarine hover:border-ultramarine dark:border-night-border dark:bg-night dark:text-blue-300"
                    >
                      Google 学术
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                    <a
                      href={externalLinks.sep}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1 rounded-lg border border-paper-border bg-paper py-1.5 text-[11px] font-medium text-cinnabar hover:border-cinnabar dark:border-night-border dark:bg-night dark:text-[#E28A77]"
                    >
                      斯坦福百科
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                  </div>
                </div>
              )}

              {/* 3. 书库精读归档直达 */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-ink-subtle dark:text-night-muted">
                    <BookOpen className="h-3 w-3 text-cinnabar" />
                    精读归档著作
                  </p>
                  {selectedNode.nodeType === 'book' && !titleSet.has(cleanTerm) && (
                    <button
                      type="button"
                      onClick={() => onGenerateBook(cleanTerm)}
                      className="inline-flex items-center gap-1 rounded-md bg-cinnabar px-2 py-0.5 text-[10px] font-medium text-paper"
                    >
                      <Sparkles className="h-3 w-3" />
                      AI 精读此书
                    </button>
                  )}
                </div>

                {selectedMonograph ? (
                  <button
                    type="button"
                    onClick={() => onJumpToMonograph(selectedMonograph.id)}
                    className="flex w-full items-center justify-between rounded-xl border border-cinnabar/35 bg-cinnabar/10 px-3 py-2 text-left text-xs font-semibold text-cinnabar dark:text-[#E28A77]"
                  >
                    <span>进入《{selectedMonograph.title}》精读详情</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : relatedEntity ? (
                  <div className="space-y-1.5">
                    {relatedEntity.relationNotes.map((rn, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onJumpToMonograph(rn.monographId)}
                        className="flex w-full items-start justify-between gap-2 rounded-xl border border-paper-border bg-paper px-3 py-2 text-left transition hover:border-cinnabar/50 dark:border-night-border dark:bg-night"
                      >
                        <div className="min-w-0">
                          <p className="font-serif text-xs font-bold text-ink dark:text-night-text">
                            《{rn.monographTitle}》
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-muted dark:text-night-muted">
                            {rn.note}
                          </p>
                        </div>
                        <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cinnabar" />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* 4. 我的相关笔记直达 */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-ink-subtle dark:text-night-muted">
                    <NotebookPen className="h-3 w-3 text-ultramarine dark:text-blue-300" />
                    我的相关笔记 ({matchingNotes.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => onCreateNoteForEntity(cleanTerm)}
                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-ultramarine dark:text-blue-300"
                  >
                    <Plus className="h-3 w-3" />
                    写双链笔记
                  </button>
                </div>

                {matchingNotes.length === 0 ? (
                  <p className="text-[11px] text-ink-subtle dark:text-night-muted">
                    暂无包含「{cleanTerm}」的笔记，点击右侧「写双链笔记」可自动建立 `[[{cleanTerm}]]` 关联。
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {matchingNotes.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => onOpenNote(n)}
                        className="flex w-full items-start justify-between gap-2 rounded-xl border border-paper-border bg-paper px-3 py-2 text-left transition hover:border-ultramarine/50 dark:border-night-border dark:bg-night"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-serif text-xs font-semibold text-ink dark:text-night-text">
                            {n.title}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-ink-muted dark:text-night-muted">
                            《{n.monographTitle}》 · {n.content}
                          </p>
                        </div>
                        <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ultramarine dark:text-blue-300" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
