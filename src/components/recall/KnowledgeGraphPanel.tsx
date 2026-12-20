import React, { useMemo, useState } from 'react';
import { ArrowRight, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { AggregatedEntity, Monograph } from '../../types';
import { GraphNode, buildKnowledgeGraphData } from '../../services/knowledgeGraph';

interface KnowledgeGraphPanelProps {
  monograph: Monograph;
  allMonographs: Monograph[];
  allEntities: AggregatedEntity[];
  onJumpToMonograph: (monographId: string) => void;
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
  book: '延伸著作',
};

export const KnowledgeGraphPanel: React.FC<KnowledgeGraphPanelProps> = ({
  monograph,
  allMonographs,
  allEntities,
  onJumpToMonograph,
}) => {
  const [scope, setScope] = useState<'book' | 'library'>('library');
  const [zoom, setZoom] = useState(1);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(`m:${monograph.id}`);

  const { nodes, edges } = useMemo(
    () =>
      buildKnowledgeGraphData(
        allMonographs,
        allEntities,
        scope === 'book' ? monograph.id : null
      ),
    [allMonographs, allEntities, scope, monograph.id]
  );

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const selectedNode = selectedNodeId ? nodeById.get(selectedNodeId) || null : null;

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

  return (
    <div className="flex h-full flex-col">
      {/* 顶部切换与缩放 */}
      <div className="flex items-center justify-between border-b border-paper-border px-4 py-2.5 dark:border-night-border">
        <div className="flex rounded-lg bg-paper-warm p-0.5 text-[11px] dark:bg-night-elevated">
          <button
            type="button"
            onClick={() => setScope('library')}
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
            onClick={() => setScope('book')}
            className={`rounded-md px-2.5 py-1 font-medium ${
              scope === 'book'
                ? 'bg-paper-card text-ink shadow-sm dark:bg-night-surface dark:text-night-text'
                : 'text-ink-muted dark:text-night-muted'
            }`}
          >
            本书局部图谱
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.15).toFixed(2)))}
            className="rounded-lg border border-paper-border p-1.5 text-ink-muted dark:border-night-border dark:text-night-muted"
            aria-label="缩小"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="rounded-lg border border-paper-border p-1.5 text-ink-muted dark:border-night-border dark:text-night-muted"
            aria-label="重置"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
            className="rounded-lg border border-paper-border p-1.5 text-ink-muted dark:border-night-border dark:text-night-muted"
            aria-label="放大"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 图例 */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-2 text-[10px] text-ink-subtle dark:text-night-muted">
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

      {/* SVG 交互式星丛图谱画布 */}
      <div className="relative flex-1 overflow-auto bg-paper-warm/40 dark:bg-night-surface/50">
        <svg
          viewBox="0 0 600 460"
          className="h-full w-full min-h-[320px] select-none transition-transform duration-200"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
        >
          {/* 连线 */}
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

          {/* 节点 */}
          {nodes.map((node) => {
            const isSelected = node.id === selectedNodeId;
            const isDimmed = selectedNodeId && !connectedNodeIds.has(node.id);
            const r = node.nodeType === 'monograph' ? 14 : 6 + node.weight * 2.2;
            const fill = NODE_COLORS[node.nodeType];

            return (
              <g
                key={node.id}
                onClick={() => setSelectedNodeId(node.id)}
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

      {/* 底部选中节点详情条 */}
      {selectedNode && (
        <div className="border-t border-paper-border bg-paper-card px-4 py-3 dark:border-night-border dark:bg-night-surface pb-safe">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-cinnabar dark:text-[#E28A77]">
                {NODE_LABELS[selectedNode.nodeType]}
              </span>
              <p className="truncate font-serif text-sm font-bold text-ink dark:text-night-text">
                {selectedNode.label}
              </p>
              {relatedEntity && (
                <p className="mt-0.5 truncate text-[11px] text-ink-subtle dark:text-night-muted">
                  关联著作：{relatedEntity.relationNotes.map((r) => `《${r.monographTitle}》`).join('、')}
                </p>
              )}
            </div>

            {selectedNode.nodeType === 'monograph' &&
              selectedNode.monographId &&
              selectedNode.monographId !== monograph.id && (
                <button
                  type="button"
                  onClick={() => onJumpToMonograph(selectedNode.monographId!)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-cinnabar px-3 py-1.5 text-xs font-medium text-paper"
                >
                  进入精读
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
          </div>
        </div>
      )}
    </div>
  );
};
