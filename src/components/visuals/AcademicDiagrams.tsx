import React from 'react';
import { Discipline, Monograph } from '../../types';

/**
 * 1. 核心理论原理图：
 *    - 为 3 部内置经典提供专属出版级学术示意图
 *    - 为任意 AI 生成著作自动绘制核心概念星丛张力图
 */
export const TheoryDiagramCard: React.FC<{ monograph: Monograph }> = ({ monograph }) => {
  if (monograph.id === 'seed-heidegger-being-and-time') {
    return (
      <figure className="rounded-2xl border border-paper-border bg-paper-card p-4 dark:border-night-border dark:bg-night-surface">
        <figcaption className="mb-3 flex items-center justify-between text-[11px] font-semibold text-cinnabar dark:text-[#E28A77]">
          <span>图解 · 此在（Dasein）的操心与源始时间性三维绽出</span>
          <span className="font-mono opacity-70">FIG. 01</span>
        </figcaption>
        <svg viewBox="0 0 520 230" className="w-full select-none">
          {/* 中心核：操心 */}
          <circle cx="260" cy="115" r="44" fill="#8C3B2B" fillOpacity="0.14" stroke="#8C3B2B" strokeWidth="1.6" />
          <text x="260" y="110" textAnchor="middle" className="fill-ink dark:fill-night-text" fontSize="14" fontWeight="700" fontFamily='"Noto Serif SC", serif'>操心 (Sorge)</text>
          <text x="260" y="128" textAnchor="middle" fill="#8C3B2B" fontSize="10" fontFamily='"Noto Sans SC", sans-serif'>此在整体存在结构</text>

          {/* 左：曾在 */}
          <line x1="126" y1="115" x2="216" y2="115" stroke="#2B4C7E" strokeWidth="1.4" strokeDasharray="4 3" />
          <rect x="20" y="84" width="106" height="62" rx="10" fill="#2B4C7E" fillOpacity="0.1" stroke="#2B4C7E" strokeWidth="1.2" />
          <text x="73" y="108" textAnchor="middle" className="fill-ink dark:fill-night-text" fontSize="12" fontWeight="700">曾在 (过去)</text>
          <text x="73" y="126" textAnchor="middle" className="fill-ink-muted dark:fill-night-muted" fontSize="9.5">被抛性 · 现身情态</text>

          {/* 右：将来（优先） */}
          <line x1="304" y1="115" x2="392" y2="115" stroke="#8C3B2B" strokeWidth="2" />
          <rect x="392" y="80" width="112" height="70" rx="10" fill="#8C3B2B" fillOpacity="0.14" stroke="#8C3B2B" strokeWidth="1.6" />
          <text x="448" y="106" textAnchor="middle" fill="#8C3B2B" fontSize="12.5" fontWeight="700">将来 (优先)</text>
          <text x="448" y="124" textAnchor="middle" className="fill-ink-muted dark:fill-night-muted" fontSize="9.5">向死而在 · 先行筹划</text>
          <text x="448" y="139" textAnchor="middle" fill="#8C3B2B" fontSize="8.5">★ 唤醒本真决断</text>

          {/* 下：当下 */}
          <line x1="260" y1="159" x2="260" y2="180" stroke="#5F7161" strokeWidth="1.4" />
          <rect x="172" y="180" width="176" height="40" rx="10" fill="#5F7161" fillOpacity="0.12" stroke="#5F7161" strokeWidth="1.2" />
          <text x="260" y="198" textAnchor="middle" className="fill-ink dark:fill-night-text" fontSize="11.5" fontWeight="700">当下（瞬间 vs. 沉沦常人）</text>
          <text x="260" y="212" textAnchor="middle" className="fill-ink-muted dark:fill-night-muted" fontSize="9">寓于上手用具 · 在世存在</text>

          {/* 上：存在论差异 */}
          <line x1="260" y1="71" x2="260" y2="48" stroke="#8A8377" strokeWidth="1.2" strokeDasharray="3 2" />
          <rect x="166" y="10" width="188" height="38" rx="8" fill="none" stroke="#8A8377" strokeWidth="1" />
          <text x="260" y="27" textAnchor="middle" className="fill-ink dark:fill-night-text" fontSize="11" fontWeight="600">存在本身的意义（澄明之境）</text>
          <text x="260" y="41" textAnchor="middle" className="fill-ink-subtle dark:fill-night-muted" fontSize="8.5">超越“现成存在者”的时间性地平线</text>
        </svg>
      </figure>
    );
  }

  if (monograph.id === 'seed-bourdieu-distinction') {
    return (
      <figure className="rounded-2xl border border-paper-border bg-paper-card p-4 dark:border-night-border dark:bg-night-surface">
        <figcaption className="mb-3 flex items-center justify-between text-[11px] font-semibold text-ultramarine dark:text-blue-300">
          <span>图解 · 布尔迪厄“社会空间与生活品位”二维坐标模型</span>
          <span className="font-mono opacity-70">FIG. 02</span>
        </figcaption>
        <svg viewBox="0 0 520 245" className="w-full select-none">
          {/* 坐标轴 */}
          <line x1="40" y1="125" x2="480" y2="125" stroke="#8A8377" strokeWidth="1.2" />
          <line x1="260" y1="22" x2="260" y2="225" stroke="#8A8377" strokeWidth="1.2" />

          {/* 轴标签 */}
          <text x="260" y="15" textAnchor="middle" fill="#8C3B2B" fontSize="10.5" fontWeight="700">▲ 资本总量高（统治阶级）</text>
          <text x="260" y="239" textAnchor="middle" className="fill-ink-subtle dark:fill-night-muted" fontSize="10">▼ 资本总量低（工人阶级 · 必然性趣味）</text>
          <text x="42" y="118" textAnchor="start" fill="#2B4C7E" fontSize="9.5" fontWeight="600">◀ 文化资本主导</text>
          <text x="478" y="118" textAnchor="end" fill="#B07D3B" fontSize="9.5" fontWeight="600">经济资本主导 ▶</text>

          {/* 第一象限：文化精英 */}
          <rect x="64" y="34" width="166" height="66" rx="10" fill="#2B4C7E" fillOpacity="0.12" stroke="#2B4C7E" strokeWidth="1.2" />
          <text x="147" y="54" textAnchor="middle" fill="#2B4C7E" fontSize="11.5" fontWeight="700">高校教授 · 艺术家</text>
          <text x="147" y="71" textAnchor="middle" className="fill-ink-muted dark:fill-night-muted" fontSize="9.5">先锋戏剧 / 巴赫 / 极简苦行</text>
          <text x="147" y="86" textAnchor="middle" className="fill-ink-subtle dark:fill-night-muted" fontSize="8.5">“纯粹凝视”的合法化权威</text>

          {/* 第二象限：经济精英 */}
          <rect x="290" y="34" width="166" height="66" rx="10" fill="#B07D3B" fillOpacity="0.12" stroke="#B07D3B" strokeWidth="1.2" />
          <text x="373" y="54" textAnchor="middle" fill="#9A6826" fontSize="11.5" fontWeight="700">工商业主 · 企业高管</text>
          <text x="373" y="71" textAnchor="middle" className="fill-ink-muted dark:fill-night-muted" fontSize="9.5">高尔夫 / 名酒 / 传统奢华</text>
          <text x="373" y="86" textAnchor="middle" className="fill-ink-subtle dark:fill-night-muted" fontSize="8.5">远离匮乏的“松弛感”</text>

          {/* 中层：小资产阶级 */}
          <rect x="166" y="106" width="188" height="38" rx="19" fill="#8C3B2B" fillOpacity="0.14" stroke="#8C3B2B" strokeWidth="1.3" />
          <text x="260" y="123" textAnchor="middle" fill="#8C3B2B" fontSize="11" fontWeight="700">小资产阶级（中产）</text>
          <text x="260" y="137" textAnchor="middle" className="fill-ink-muted dark:fill-night-muted" fontSize="9">文化善意 · 过度矫正 · 品味焦虑</text>

          {/* 底层：工人阶级 */}
          <rect x="140" y="164" width="240" height="50" rx="10" fill="#5F7161" fillOpacity="0.12" stroke="#5F7161" strokeWidth="1.2" />
          <text x="260" y="185" textAnchor="middle" className="fill-ink dark:fill-night-text" fontSize="11.5" fontWeight="700">产业工人与农民（实用美学）</text>
          <text x="260" y="202" textAnchor="middle" className="fill-ink-muted dark:fill-night-muted" fontSize="9.5">重实用、重分量、坦诚直白 · 排斥矫揉造作</text>
        </svg>
      </figure>
    );
  }

  if (monograph.id === 'seed-benjamin-mechanical-reproduction') {
    return (
      <figure className="rounded-2xl border border-paper-border bg-paper-card p-4 dark:border-night-border dark:bg-night-surface">
        <figcaption className="mb-3 flex items-center justify-between text-[11px] font-semibold text-amber-800 dark:text-amber-300">
          <span>图解 · 复制技术演进中“灵晕凋谢”与“展示价值跃升”曲线</span>
          <span className="font-mono opacity-70">FIG. 03</span>
        </figcaption>
        <svg viewBox="0 0 520 220" className="w-full select-none">
          {/* 坐标底座 */}
          <line x1="50" y1="180" x2="480" y2="180" stroke="#8A8377" strokeWidth="1.2" />
          <line x1="50" y1="24" x2="50" y2="180" stroke="#8A8377" strokeWidth="1.2" />

          {/* 曲线1：膜拜价值 / 灵晕（下降） */}
          <path d="M 65 44 C 170 48, 280 120, 460 168" fill="none" stroke="#8C3B2B" strokeWidth="2.5" />
          <text x="108" y="38" fill="#8C3B2B" fontSize="10.5" fontWeight="700">膜拜价值 &amp; 灵晕 (Aura)</text>

          {/* 曲线2：展示价值 / 大众可及性（上升） */}
          <path d="M 65 166 C 180 156, 290 78, 460 36" fill="none" stroke="#2B4C7E" strokeWidth="2.5" />
          <text x="348" y="34" fill="#2B4C7E" fontSize="10.5" fontWeight="700">展示价值 &amp; 视觉无意识</text>

          {/* 四个时代节点 */}
          {[
            { x: 75, t: '神庙雕塑', sub: '唯一在场' },
            { x: 195, t: '版画/印刷', sub: '手工/初阶复制' },
            { x: 325, t: '摄影与电影', sub: '机械复制 · 震惊' },
            { x: 450, t: '数字 / AIGC', sub: '无原作算法生成' },
          ].map((node, i) => (
            <g key={i}>
              <line x1={node.x} y1="176" x2={node.x} y2="184" stroke="#8A8377" strokeWidth="1.2" />
              <text x={node.x} y="198" textAnchor="middle" className="fill-ink dark:fill-night-text" fontSize="10" fontWeight="600">{node.t}</text>
              <text x={node.x} y="212" textAnchor="middle" className="fill-ink-subtle dark:fill-night-muted" fontSize="8.5">{node.sub}</text>
            </g>
          ))}
        </svg>
      </figure>
    );
  }

  // 通用动态概念星图（适用于所有 AI 新生成的任意著作）
  const concepts = monograph.concepts.slice(0, 6);
  const cx = 260;
  const cy = 115;
  return (
    <figure className="rounded-2xl border border-paper-border bg-paper-card p-4 dark:border-night-border dark:bg-night-surface">
      <figcaption className="mb-3 flex items-center justify-between text-[11px] font-semibold text-cinnabar dark:text-[#E28A77]">
        <span>图解 · 《{monograph.title}》核心理论概念星图</span>
        <span className="font-mono opacity-70">CONCEPT MAP</span>
      </figcaption>
      <svg viewBox="0 0 520 230" className="w-full select-none">
        {concepts.map((c, idx) => {
          const angle = (idx / Math.max(1, concepts.length)) * Math.PI * 2 - Math.PI / 2;
          const x = cx + Math.cos(angle) * 165;
          const y = cy + Math.sin(angle) * 78;
          return (
            <g key={c.id || idx}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke="#8C3B2B" strokeOpacity="0.35" strokeWidth="1.3" strokeDasharray="3 3" />
              <rect x={x - 54} y={y - 18} width="108" height="36" rx="18" fill="#2B4C7E" fillOpacity="0.12" stroke="#2B4C7E" strokeWidth="1.1" />
              <text x={x} y={y + 4} textAnchor="middle" className="fill-ink dark:fill-night-text" fontSize="10.5" fontWeight="600" fontFamily='"Noto Serif SC", serif'>
                {c.term.length > 8 ? `${c.term.slice(0, 7)}…` : c.term}
              </text>
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r="44" fill="#8C3B2B" fillOpacity="0.14" stroke="#8C3B2B" strokeWidth="1.6" />
        <text x={cx} y={cy + 4} textAnchor="middle" fill="#8C3B2B" fontSize="11.5" fontWeight="700" fontFamily='"Noto Serif SC", serif'>
          {monograph.title.length > 7 ? `${monograph.title.slice(0, 6)}…` : monograph.title}
        </text>
      </svg>
    </figure>
  );
};

/**
 * 2. 逐章论证演进流图
 */
export const ChapterFlowDiagram: React.FC<{ monograph: Monograph }> = ({ monograph }) => {
  const chapters = monograph.chapters;
  if (chapters.length === 0) return null;

  return (
    <div className="rounded-2xl border border-paper-border bg-paper-card p-4 dark:border-night-border dark:bg-night-surface">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-cinnabar dark:text-[#E28A77]">
        全书论证骨架流程图（共 {chapters.length} 阶推进）
      </p>
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {chapters.map((ch, idx) => (
          <React.Fragment key={idx}>
            <div className="w-36 shrink-0 rounded-xl border border-paper-border bg-paper-warm/70 p-2.5 dark:border-night-border dark:bg-night-elevated">
              <span className="text-[10px] font-bold text-cinnabar dark:text-[#E28A77]">
                0{idx + 1} · {ch.number}
              </span>
              <p className="mt-1 line-clamp-2 font-serif text-xs font-semibold leading-snug text-ink dark:text-night-text">
                {ch.title}
              </p>
            </div>
            {idx < chapters.length - 1 && (
              <span className="shrink-0 font-mono text-xs text-cinnabar/60">→</span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

/**
 * 3. 作者代表作出版史横向时间轴图表
 */
export const AuthorTimelineChart: React.FC<{ monograph: Monograph }> = ({ monograph }) => {
  const works = monograph.authorContext.majorWorks;
  if (!works || works.length === 0) return null;

  return (
    <div className="rounded-2xl border border-paper-border bg-paper-card p-4 dark:border-night-border dark:bg-night-surface">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-ultramarine dark:text-blue-300">
        学术著作年表时间轴 · {monograph.author}
      </p>
      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2 pt-1">
        {works.map((w, idx) => {
          const isCurrent = w.title.includes(monograph.title);
          return (
            <div key={idx} className="relative w-40 shrink-0 pt-4">
              <div className="absolute left-0 right-0 top-1.5 h-0.5 bg-paper-border dark:bg-night-border" />
              <div
                className={`absolute left-3 top-0 h-3.5 w-3.5 rounded-full border-2 border-paper dark:border-night ${
                  isCurrent ? 'bg-cinnabar scale-110' : 'bg-ultramarine'
                }`}
              />
              <span
                className={`font-display text-sm font-bold ${
                  isCurrent ? 'text-cinnabar dark:text-[#E28A77]' : 'text-ultramarine dark:text-blue-300'
                }`}
              >
                {w.year}
              </span>
              <p className="mt-0.5 font-serif text-xs font-bold text-ink dark:text-night-text">
                《{w.title}》
              </p>
              <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-ink-muted dark:text-night-muted">
                {w.note}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * 4. 首页跨学科阅读分布图表
 */
export const DisciplineDistributionChart: React.FC<{ monographs: Monograph[] }> = ({
  monographs,
}) => {
  const counts = new Map<Discipline, number>();
  monographs.forEach((m) => {
    counts.set(m.discipline, (counts.get(m.discipline) || 0) + 1);
  });
  const entries = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  const maxVal = Math.max(1, ...entries.map((e) => e[1]));

  if (entries.length === 0) return null;

  return (
    <div className="mb-5 rounded-2xl border border-paper-border bg-paper-card p-4 dark:border-night-border dark:bg-night-surface">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted dark:text-night-muted">
          智识版图 · 学科分布图表
        </span>
        <span className="text-[11px] text-ink-subtle dark:text-night-muted">
          共覆盖 {entries.length} 个学科
        </span>
      </div>
      <div className="space-y-2">
        {entries.slice(0, 6).map(([disc, count]) => (
          <div key={disc} className="flex items-center gap-2.5 text-xs">
            <span className="w-14 shrink-0 text-right text-[11px] font-medium text-ink-muted dark:text-night-muted">
              {disc}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper-warm dark:bg-night-elevated">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cinnabar to-ultramarine transition-all duration-500"
                style={{ width: `${Math.max(12, Math.round((count / maxVal) * 100))}%` }}
              />
            </div>
            <span className="w-6 shrink-0 font-mono text-[11px] text-ink-subtle dark:text-night-muted">
              {count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
