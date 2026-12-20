import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Maximize2 } from 'lucide-react';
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

function getTouchDistance(t1: React.Touch, t2: React.Touch): number {
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.hypot(dx, dy);
}

export const KnowledgeGraphPanel: React.FC<KnowledgeGraphPanelProps> = ({
  monograph,
  allMonographs,
  allEntities,
  onJumpToMonograph,
}) => {
  const [scope, setScope] = useState<'book' | 'library'>('library');
  const [denseMode, setDenseMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(`m:${monograph.id}`);

  // 手势状态引用（避免高频重渲染卡顿）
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

  // ============== 桌面端鼠标拖拽 + 滚轮缩放 ==============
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

  return (
    <div className="flex h-full flex-col">
      {/* 顶部切换与极简复位 */}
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
            title="在精简视图与全景高密视图之间切换"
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
        <span className="opacity-75">双指捏合缩放 · 单指自由拖拽</span>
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
          className="h-full w-full min-h-[320px] select-none"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: 'center center',
            willChange: 'transform',
          }}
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
                onClick={(e) => {
                  e.stopPropagation();
                  if (!gestureRef.current.moved) {
                    setSelectedNodeId(node.id);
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
