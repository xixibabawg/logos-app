import {
  AggregatedEntity,
  EntityKind,
  KnowledgeConnection,
  Monograph,
  QuizCard,
  ReadingNote,
} from '../types';

const KNOWN_THINKERS = [
  '柏拉图', '亚里士多德', '苏格拉底', '巴门尼德', '赫拉克利特', '奥古斯丁',
  '笛卡尔', '斯宾诺莎', '莱布尼茨', '洛克', '休谟', '卢梭', '康德', '黑格尔',
  '克尔凯郭尔', '尼采', '马克思', '恩格斯', '韦伯', '涂尔干', '齐美尔',
  '胡塞尔', '狄尔泰', '海德格尔', '阿伦特', '伽达默尔', '萨特', '梅洛-庞蒂',
  '列维纳斯', '福柯', '德里达', '布尔迪厄', '罗兰·巴特', '鲍德里亚',
  '本雅明', '阿多诺', '霍克海默', '哈贝马斯', '布莱希特', '弗洛伊德', '荣格',
  '拉康', '马塞尔·莫斯', '列维-斯特劳斯', '格尔茨', '布罗代尔', '萨义德',
  '巴赫金', '约翰·伯格', '苏珊·桑塔格', '麦克卢汉', '罗尔斯', '库恩',
  '孔子', '老子', '庄子', '司马迁', '王阳明', '费孝通', '李泽厚',
];

function buildMonographCorpus(m: Monograph): string {
  return [
    m.title,
    m.author,
    m.thesisStatement,
    m.overview.summary,
    m.overview.coreProblem,
    m.overview.methodology,
    m.authorContext.biography,
    m.authorContext.lineage,
    m.authorContext.historicalCoordinate,
    m.historicalContext.eraContext,
    m.historicalContext.academicDebates,
    m.historicalContext.knowledgePosition,
    m.essay.abstract,
    m.essay.bodyMarkdown,
  ].join('\n');
}

export interface BookEntityExtraction {
  monographId: string;
  entities: { kind: EntityKind; label: string; note: string; mentionCount?: number }[];
}

/**
 * 从单部著作的 7 大模块、用户笔记 [[双链]] 以及 AI/原著全文持久化的连接中提取全部实体
 */
export function extractEntitiesForMonograph(
  monograph: Monograph,
  notes: ReadingNote[],
  savedConnections: KnowledgeConnection[]
): BookEntityExtraction {
  const seen = new Map<string, { kind: EntityKind; label: string; note: string; mentionCount?: number }>();
  const add = (kind: EntityKind, rawLabel: string, note: string, mentionCount?: number) => {
    const label = rawLabel.trim();
    if (!label || label.length < 2 || label.length > 28) return;
    const key = `${kind}:${label}`;
    if (!seen.has(key)) {
      seen.set(key, { kind, label, note, mentionCount });
    }
  };

  // 1. 著作作者本身
  add('person', monograph.author, `本书作者（${monograph.publishYear}）`);

  // 2. 核心概念卡片
  monograph.concepts.forEach((c) => {
    add('concept', c.term, c.definition.slice(0, 60));
  });

  // 3. 二级学科 / 关键词
  (monograph.subDisciplines || []).forEach((s) => {
    add('concept', s, `《${monograph.title}》所属核心议题`);
  });

  // 4. 全文扫描思想家人物
  const corpus = buildMonographCorpus(monograph);
  KNOWN_THINKERS.forEach((thinker) => {
    if (corpus.includes(thinker) && thinker !== monograph.author) {
      add('person', thinker, `在《${monograph.title}》思想史脉络或深度论文中被重点提及与对话`);
    }
  });

  // 5. 提取正文中提到的关联书名《xxx》
  const bookMatches = corpus.match(/《([^《》]{2,18})》/g) || [];
  bookMatches.forEach((m) => {
    const clean = m.slice(1, -1).trim();
    if (
      clean &&
      clean !== monograph.title &&
      !clean.includes('哲学研究') &&
      !clean.includes('社会学研究') &&
      !clean.includes('文艺研究')
    ) {
      add('book', clean, `在《${monograph.title}》中被引用或进行思想史对话的著作`);
    }
  });

  // 6. 解析该书笔记中的 [[双链]] 语法
  notes
    .filter((n) => n.monographId === monograph.id)
    .forEach((n) => {
      const links = n.content.match(/\[\[([^\[\]]{2,24})\]\]/g) || [];
      links.forEach((lk) => {
        const label = lk.slice(2, -2).trim();
        add('concept', label, `来自你的笔记「${n.title}」中的 [[双链]]`);
      });
    });

  // 7. 合并 AI 发现、原著全文挖掘或用户手动创建的持久化连接
  savedConnections
    .filter((c) => c.monographId === monograph.id)
    .forEach((c) => {
      seen.set(`${c.kind}:${c.label}`, {
        kind: c.kind,
        label: c.label,
        note: c.relationNote,
        mentionCount: c.mentionCount,
      });
    });

  return {
    monographId: monograph.id,
    entities: Array.from(seen.values()),
  };
}

/**
 * 聚合整个书库的跨著作实体连接（返回按出现频次降序排列的实体表）
 */
export function buildLibraryEntityIndex(
  monographs: Monograph[],
  notes: ReadingNote[],
  savedConnections: KnowledgeConnection[]
): {
  allEntities: AggregatedEntity[];
  byMonograph: Record<string, AggregatedEntity[]>;
} {
  const entityMap = new Map<string, AggregatedEntity>();
  const bookTitleMap = new Map(monographs.map((m) => [m.id, m.title]));

  for (const m of monographs) {
    const ext = extractEntitiesForMonograph(m, notes, savedConnections);
    for (const e of ext.entities) {
      const key = `${e.kind}:${e.label}`;
      const existing = entityMap.get(key);
      if (existing) {
        if (!existing.monographIds.includes(m.id)) {
          existing.monographIds.push(m.id);
          existing.count += 1;
          existing.totalMentions = (existing.totalMentions || 0) + (e.mentionCount || 0);
          existing.relationNotes.push({
            monographId: m.id,
            monographTitle: m.title,
            note: e.note,
          });
        }
      } else {
        entityMap.set(key, {
          key,
          kind: e.kind,
          label: e.label,
          count: 1,
          totalMentions: e.mentionCount || 0,
          monographIds: [m.id],
          relationNotes: [
            {
              monographId: m.id,
              monographTitle: bookTitleMap.get(m.id) || m.title,
              note: e.note,
            },
          ],
        });
      }
    }
  }

  const allEntities = Array.from(entityMap.values()).sort(
    (a, b) =>
      b.count - a.count ||
      (b.totalMentions || 0) - (a.totalMentions || 0) ||
      a.label.localeCompare(b.label, 'zh-CN')
  );

  const byMonograph: Record<string, AggregatedEntity[]> = {};
  for (const m of monographs) {
    byMonograph[m.id] = allEntities.filter((e) => e.monographIds.includes(m.id));
  }

  return { allEntities, byMonograph };
}

export interface GraphNode {
  id: string;
  label: string;
  nodeType: 'monograph' | EntityKind;
  monographId?: string;
  weight: number;
  x: number;
  y: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  label?: string;
}

/**
 * 构建可视化知识图谱（支持单书局部视图 / 全书库宏观星丛视图）
 */
export function buildKnowledgeGraphData(
  monographs: Monograph[],
  allEntities: AggregatedEntity[],
  focusMonographId: string | null,
  denseMode = false
): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const nodeMap = new Map<string, GraphNode>();

  const targetMonographs = focusMonographId
    ? monographs.filter((m) => m.id === focusMonographId)
    : monographs;

  const width = 600;
  const height = 460;
  const cx = width / 2;
  const cy = height / 2;

  // 1. 放置著作核心节点
  targetMonographs.forEach((m, idx) => {
    const angle = (idx / Math.max(1, targetMonographs.length)) * Math.PI * 2 - Math.PI / 2;
    const radius = targetMonographs.length === 1 ? 0 : 120;
    const node: GraphNode = {
      id: `m:${m.id}`,
      label: `《${m.title}》`,
      nodeType: 'monograph',
      monographId: m.id,
      weight: 4,
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
    nodes.push(node);
    nodeMap.set(node.id, node);
  });

  // 2. 筛选最具代表性的实体节点（跨书共现与原著高频优先，支持全景高密模式）
  const limit = denseMode
    ? focusMonographId
      ? 42
      : 48
    : focusMonographId
      ? 18
      : 24;

  const relevantEntities = allEntities
    .filter((e) =>
      focusMonographId
        ? e.monographIds.includes(focusMonographId)
        : e.count >= 2 || (e.totalMentions || 0) >= 3 || e.kind === 'person' || e.kind === 'concept'
    )
    .slice(0, limit);

  relevantEntities.forEach((e, idx) => {
    const angle = (idx / Math.max(1, relevantEntities.length)) * Math.PI * 2;
    // 跨书共现的桥梁节点靠近中心，高密模式下分内外双环排布避免重叠
    const isBridge = !focusMonographId && e.count >= 2;
    const radius = focusMonographId
      ? denseMode
        ? 110 + (idx % 3) * 58
        : 140 + (idx % 2) * 42
      : isBridge
        ? 55 + (idx % 3) * 24
        : denseMode
          ? 155 + (idx % 3) * 46
          : 185 + (idx % 2) * 28;

    const node: GraphNode = {
      id: e.key,
      label: e.kind === 'book' ? `《${e.label}》` : e.label,
      nodeType: e.kind,
      weight: Math.min(3.5, 1 + e.count * 0.65),
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
    nodes.push(node);
    nodeMap.set(node.id, node);

    e.monographIds.forEach((mid) => {
      if (nodeMap.has(`m:${mid}`)) {
        edges.push({
          source: `m:${mid}`,
          target: node.id,
        });
      }
    });
  });

  return { nodes, edges };
}

/**
 * SM-2 遗忘曲线间隔重复调度算法
 */
export function applySm2Review(
  card: QuizCard,
  rating: 'again' | 'good' | 'easy'
): QuizCard {
  const now = Date.now();
  let { repetitions, intervalDays, easeFactor } = card;

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else if (rating === 'good') {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 3;
    else intervalDays = Math.round(intervalDays * easeFactor);
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 4;
    else intervalDays = Math.round(intervalDays * (easeFactor + 0.15));
    easeFactor = Math.min(3.0, easeFactor + 0.15);
  }

  return {
    ...card,
    repetitions,
    intervalDays,
    easeFactor,
    lastReviewedAt: now,
    nextReviewAt: now + intervalDays * 86400000,
  };
}
