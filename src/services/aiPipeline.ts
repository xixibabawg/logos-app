import {
  AIConfig,
  AIProvider,
  AuthorContext,
  ChapterSummary,
  ClassicQuote,
  ConceptCard,
  Discipline,
  HistoricalContext,
  JournalEssay,
  Monograph,
  MonographOverview,
  PipelineProgress,
  ALL_DISCIPLINES,
} from '../types';

export const PROVIDER_PRESETS: Record<
  AIProvider,
  { label: string; baseUrl: string; defaultModel: string; placeholderKey: string; hint: string }
> = {
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o',
    placeholderKey: 'sk-...',
    hint: '推荐 gpt-4o 或 gpt-4.1，人文社科深度写作质量极佳',
  },
  deepseek: {
    label: 'DeepSeek（深度求索）',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    placeholderKey: 'sk-...',
    hint: '中文学术写作性价比极高，支持 deepseek-chat / deepseek-reasoner',
  },
  gemini: {
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-pro',
    placeholderKey: 'AIza...',
    hint: '超长上下文与学术文献整合能力突出',
  },
  claude: {
    label: 'Anthropic Claude',
    baseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-7-sonnet-20250219',
    placeholderKey: 'sk-ant-...',
    hint: '文风克制凝练，极适合撰写人文社科权威期刊深度长文',
  },
  custom: {
    label: '自定义 OpenAI 兼容接口',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'anthropic/claude-3.5-sonnet',
    placeholderKey: 'sk-...',
    hint: '兼容 OpenRouter、硅基流动、OneAPI 或本地 Ollama',
  },
};

function cleanJsonString(raw: string): string {
  let text = raw.trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    text = fenced[1].trim();
  }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }
  return text;
}

export function parseJsonSafely<T>(raw: string, stageName: string): T {
  const cleaned = cleanJsonString(raw);
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // 尝试修复常见尾随逗号
    const noTrailingComma = cleaned.replace(/,\s*([}\]])/g, '$1');
    try {
      return JSON.parse(noTrailingComma) as T;
    } catch (err) {
      throw new Error(
        `AI 在「${stageName}」返回了非标准 JSON 格式，请重试或更换更稳定的模型。详情：${
          err instanceof Error ? err.message : String(err)
        }`
      );
    }
  }
}

export async function callLLM(
  config: AIConfig,
  systemPrompt: string,
  userPrompt: string,
  expectJson = true
): Promise<string> {
  if (!config.apiKey.trim()) {
    throw new Error('请先在「设置 / AI 引擎」中填写您的 API Key。');
  }

  const baseUrl = config.baseUrl.replace(/\/+$/, '');

  if (config.provider === 'gemini') {
    const url = `${baseUrl}/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(
      config.apiKey.trim()
    )}`;
    const body: Record<string, unknown> = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: config.temperature,
        ...(expectJson ? { responseMimeType: 'application/json' } : {}),
      },
    };
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API 请求失败 (${res.status}): ${errText.slice(0, 240)}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini API 未返回有效文本内容。');
    return text;
  }

  if (config.provider === 'claude') {
    const url = `${baseUrl}/messages`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey.trim(),
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.model,
        max_tokens: 8192,
        temperature: config.temperature,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Claude API 请求失败 (${res.status}): ${errText.slice(0, 240)}`);
    }
    const data = await res.json();
    const text = data?.content?.[0]?.text;
    if (!text) throw new Error('Claude API 未返回有效文本内容。');
    return text;
  }

  // OpenAI / DeepSeek / Custom OpenAI-compatible
  const url = `${baseUrl}/chat/completions`;
  const payload: Record<string, unknown> = {
    model: config.model,
    temperature: config.temperature,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  };

  // 部分推理模型不支持 response_format，仅在明确需要 JSON 且非 reasoner 时开启
  if (expectJson && !config.model.toLowerCase().includes('reasoner') && !config.model.startsWith('o1')) {
    payload.response_format = { type: 'json_object' };
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey.trim()}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`模型 API 请求失败 (${res.status}): ${errText.slice(0, 240)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('API 响应缺少有效内容。');
  return content;
}

interface Stage1Output {
  title: string;
  originalTitle: string;
  author: string;
  authorOriginal?: string;
  publishYear: string;
  discipline: Discipline;
  subDisciplines?: string[];
  thesisStatement: string;
  estimatedMinutes: number;
  overview: MonographOverview;
  authorContext: AuthorContext;
  historicalContext: HistoricalContext;
}

interface Stage2ChaptersOutput {
  chapters: ChapterSummary[];
}

interface Stage3ConceptsQuotesOutput {
  concepts: ConceptCard[];
  quotes: ClassicQuote[];
}

interface Stage4EssayPlanOutput {
  title: string;
  subtitle?: string;
  abstract: string;
  keywords: string[];
  outline: string[];
  references: string[];
}

function normalizeDiscipline(input: string): Discipline {
  if (ALL_DISCIPLINES.includes(input as Discipline)) {
    return input as Discipline;
  }
  const matched = ALL_DISCIPLINES.find((d) => input.includes(d));
  return matched || '哲学';
}

export async function generateMonographWithPipeline(
  config: AIConfig,
  params: { bookTitle: string; authorHint?: string; disciplineHint?: Discipline | '' },
  onProgress: (progress: PipelineProgress) => void
): Promise<Monograph> {
  const { bookTitle, authorHint, disciplineHint } = params;
  const bookSpec = [
    `目标著作：《${bookTitle}》`,
    authorHint ? `作者提示：${authorHint}` : '',
    disciplineHint ? `学科倾向：${disciplineHint}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  // ============== STAGE 1: 元信息、作者与成书背景 ==============
  onProgress({
    stage: 1,
    percent: 10,
    label: '阶段 1/5 · 考据元信息与思想史坐标',
    detail: '正在构建著作概览、核心问题意识、作者师承脉络与成书时代背景…',
  });

  const stage1System = `你是中文人文社科领域（参照《哲学研究》《社会学研究》《文艺研究》及三联/商务印书馆学术译丛水准）的资深学术编辑与思想史学者。
你必须严格输出合法 JSON（不要输出任何解释文字），所有内容使用严谨、凝练、富于学术张力的简体中文，禁止空话套话。`;

  const stage1User = `请为以下学术著作生成第一阶段深度档案数据：
${bookSpec}

请严格按以下 JSON 结构输出：
{
  "title": "中文通行书名（不含书名号）",
  "originalTitle": "原著外文书名或古籍原名",
  "author": "作者中文通行译名",
  "authorOriginal": "作者外文原名（可留空）",
  "publishYear": "初版年份（如 1927）",
  "discipline": "从以下十选一：哲学、社会学、人类学、历史学、艺术学、美学、心理学、文学理论、政治哲学、科学史",
  "subDisciplines": ["二级学科1", "二级学科2", "二级学科3"],
  "thesisStatement": "一句话高度凝练全书的核心命题（60-100字，具备思想锐度）",
  "estimatedMinutes": 45,
  "overview": {
    "summary": "350-500字完整内容介绍，点明著作的理论骨架、卷次结构与层层推进逻辑",
    "coreProblem": "280-400字，深度剖析本书试图解决什么根本问题意识与学术困境",
    "methodology": "220-320字，阐明作者的方法论创新、论证路径与独特修辞策略"
  },
  "authorContext": {
    "biography": "280-380字作者生平与关键学术转折",
    "lineage": "240-340字学术师承（上承何人、下启何派、与同时代哪几位学者交锋）",
    "majorWorks": [
      { "title": "代表作1", "year": "年份", "note": "学术定位与核心贡献" },
      { "title": "代表作2", "year": "年份", "note": "学术定位与核心贡献" },
      { "title": "代表作3", "year": "年份", "note": "学术定位与核心贡献" },
      { "title": "代表作4", "year": "年份", "note": "学术定位与核心贡献" }
    ],
    "historicalCoordinate": "180-260字总结该书在思想史上的坐标"
  },
  "historicalContext": {
    "eraContext": "240-340字著作诞生时的时代语境与社会文化危机",
    "academicDebates": "240-340字本书直接介入或反驳的核心学术争论",
    "knowledgePosition": "220-300字该书在后续知识史中的接受、翻译与论争"
  }
}`;

  const stage1Raw = await callLLM(config, stage1System, stage1User, true);
  const stage1 = parseJsonSafely<Stage1Output>(stage1Raw, '元信息与思想史坐标');

  // ============== STAGE 2: 独立深度逐章精析 ==============
  onProgress({
    stage: 2,
    percent: 28,
    label: '阶段 2/5 · 逐章深度逻辑拆解与文本细读',
    detail: `已锁定《${stage1.title}》，正在逐卷逐章还原论证链条、关键节点与典型例证…`,
  });

  const stage2System = `你是专攻人文社科经典文本细读的研究生导师。请严格拒绝流水账式一句话概括，必须逐章还原作者的推演逻辑、反驳对象与经典文本例证。严格输出合法 JSON。`;

  const stage2User = `著作：《${stage1.title}》（${stage1.originalTitle}），作者：${stage1.author}（${stage1.publishYear}），学科：${stage1.discipline}。
核心命题：${stage1.thesisStatement}
全书概览：${stage1.overview.summary}

请生成 8~10 个主体章节/卷次的**深度逐章精要**，严格按以下 JSON 结构输出：
{
  "chapters": [
    {
      "number": "准确章节/卷次编号（如 导论 / 第一篇·第1-2章 / 第一卷）",
      "title": "章节标题",
      "coreArgument": "220-340字深度论证还原：清晰交代本章从什么具体困境切入、如何层层推演、反驳了谁、最终得出什么核心结论（严禁泛泛概括）",
      "keyNodes": [
        "关键论证节点1（包含具体概念与逻辑转折）",
        "关键论证节点2",
        "关键论证节点3",
        "关键论证节点4"
      ],
      "textEvidence": "120-200字文本细读与例证剖析：结合原书中具体的比喻、案例、典故或关键段落展开细读（如锤子分析、巴赫平均律调查、周易引证等）"
    }
  ]
}`;

  const stage2Raw = await callLLM(config, stage2System, stage2User, true);
  const stage2 = parseJsonSafely<Stage2ChaptersOutput>(stage2Raw, '逐章深度精析');

  // ============== STAGE 3: 核心概念矩阵 + 原典金句深度笺注 ==============
  onProgress({
    stage: 3,
    percent: 48,
    label: '阶段 3/5 · 提炼核心概念与原典金句长笺注',
    detail: `正在为《${stage1.title}》打造 6~8 张理论概念卡与 10 条带深度学术笺注的原典金句…`,
  });

  const stage3System = `你是精通中西古典与现代人文术语的学术辞典编纂专家。你撰写的每一条概念卡片与金句笺注都必须有扎实的概念辨析、词源或语境考据及思想史互文。严格输出合法 JSON。`;

  const stage3User = `著作：《${stage1.title}》（${stage1.originalTitle}），作者：${stage1.author}（${stage1.publishYear}）。
核心命题：${stage1.thesisStatement}
章节脉络：${stage2.chapters.map((c) => `${c.number} ${c.title}`).join(' → ')}

请生成丰富的核心概念卡片与原典金句汇总，严格输出合法 JSON：
{
  "concepts": [
    {
      "id": "c1",
      "term": "核心概念中文名",
      "originalTerm": "外文或古籍原文术语",
      "definition": "100-150字精准学术界定（含词源或理论前提）",
      "mechanism": "120-180字理论运作逻辑及其与其他核心概念的张力关系",
      "contemporaryRelevance": "100-160字在当代社会、技术或学术争论中的现实启示"
    }
  ],
  "quotes": [
    {
      "id": "q1",
      "text": "极具思想密度的经典原句（忠实权威中文译文或原文）",
      "originalText": "外文原文（若为中文著作可留空或附关键注疏）",
      "chapter": "准确出处章节/卷次",
      "commentary": "120-180字深度学术笺注：点明此句在全书论证中的枢纽位置、隐含的论战对象及后世思想回响"
    }
  ]
}
硬性要求：concepts 需包含 6~8 个核心概念；quotes 需包含 10~12 条高密度原典金句，严禁敷衍简写。`;

  const stage3Raw = await callLLM(config, stage3System, stage3User, true);
  const stage3 = parseJsonSafely<Stage3ConceptsQuotesOutput>(stage3Raw, '核心概念与原典金句');

  // ============== STAGE 4: 期刊长文规划 + 前半篇（≥ 2800 字纯 Markdown） ==============
  onProgress({
    stage: 4,
    percent: 66,
    label: '阶段 4/5 · 撰写权威期刊长文（前半篇 · 2800+ 字）',
    detail: `正在制定六节论文提纲并撰写引言、文本细读与思想史谱系对话…`,
  });

  const conceptsSummary = stage3.concepts.map((c) => `${c.term}(${c.originalTerm || ''})`).join('、');

  const planRaw = await callLLM(
    config,
    `你是《哲学研究》《社会学研究》《文艺研究》主编级学者。请为一部经典著作规划一篇 6000 字级别的权威期刊专论大纲与元数据。严格输出合法 JSON。`,
    `著作：《${stage1.title}》（${stage1.originalTitle}），作者：${stage1.author}（${stage1.publishYear}），学科：${stage1.discipline}。
核心命题：${stage1.thesisStatement}
核心概念：${conceptsSummary}

请输出 JSON：
{
  "title": "权威期刊主标题（如《……：重审……的理论建构与内在张力》）",
  "subtitle": "副标题",
  "abstract": "320-450字中文权威学术摘要",
  "keywords": ["关键词1", "关键词2", "关键词3", "关键词4", "关键词5", "关键词6"],
  "outline": [
    "一、引言：问题意识与思想史切口",
    "二、文本细读与核心理论骨架的建构逻辑",
    "三、核心概念群的内在运作与方法论突破",
    "四、思想史谱系对话：承继、断裂与同代交锋",
    "五、批判性反思：理论盲区、内在悖论与学界论争",
    "六、当代回响与结语"
  ],
  "references": [
    "规范参考文献1（原著权威译本/版本，含作者、译者、出版社、年份）",
    "规范参考文献2",
    "规范参考文献3",
    "规范参考文献4",
    "规范参考文献5",
    "规范参考文献6",
    "规范参考文献7",
    "规范参考文献8"
  ]
}`,
    true
  );
  const essayPlan = parseJsonSafely<Stage4EssayPlanOutput>(planRaw, '期刊论文大纲规划');

  const part1System = `你是中文人文社科权威期刊（《哲学研究》《社会学研究》《文艺研究》）的特邀主笔。
你正在撰写一篇总字数超过 5500 字的深度学术长文的前半部分（前三节）。
写作铁律：
1. 直接输出规范 Markdown 正文（以 ## 一、…… 开头），不要输出 JSON，不要输出客套话；
2. 前半篇字数必须达到 **2800 至 3400 字**！每一节都要充分展开：有精准的概念辨析、原典文本细读、具体案例/典故剖析以及与其他思想家的正面交锋；
3. 严禁空洞赞美、严禁清单体敷衍，必须以绵密严谨的学术散文段落展开论证，适当穿插 Markdown 引用块（>）突出核心论断。`;

  const part1User = `论文标题：《${essayPlan.title}》
摘要：${essayPlan.abstract}
著作：《${stage1.title}》（${stage1.author}，${stage1.publishYear}）
核心概念：${conceptsSummary}
逐章脉络：${stage2.chapters.map((c) => `${c.number} ${c.title}：${c.coreArgument.slice(0, 70)}`).join('\n')}

请完整撰写本论文的**前三节**（每节 900~1150 字，总计不少于 2800 字）：
- ## ${essayPlan.outline[0] || '一、引言：问题意识与思想史切口'}
- ## ${essayPlan.outline[1] || '二、文本细读与核心理论骨架的建构逻辑'}
- ## ${essayPlan.outline[2] || '三、核心概念群的内在运作与方法论突破'}`;

  const essayPart1 = await callLLM(config, part1System, part1User, false);

  // ============== STAGE 5: 期刊长文后半篇（≥ 2800 字纯 Markdown） ==============
  onProgress({
    stage: 5,
    percent: 86,
    label: '阶段 5/5 · 续写权威期刊长文（后半篇 · 突破 5500 字）',
    detail: `前半篇已完成（约 ${essayPart1.length} 字），正在续写思想史对话、批判性反思与当代回响…`,
  });

  const part2System = `你是中文人文社科权威期刊的特邀主笔。请无缝承接前半篇的学术文风与论证脉络，撰写本篇 5500+ 字深度论文的后半部分（第四至第六节）。
写作铁律：
1. 直接输出规范 Markdown 正文（以 ## 四、…… 开头），不要重复前三节内容；
2. 后半篇字数必须达到 **2800 至 3400 字**！重点展开思想史谱系交锋（明确点出后续学者的批判与修正）、本书不可回避的内在理论张力/盲区，以及在 21 世纪当代语境（如数字媒介、AI、全球化或现代性危机）中的深层回响。`;

  const part2User = `论文标题：《${essayPlan.title}》
著作：《${stage1.title}》（${stage1.author}，${stage1.publishYear}）
学术争论与知识史位置：${stage1.historicalContext.academicDebates}；${stage1.historicalContext.knowledgePosition}
前半篇末尾承接语境：
${essayPart1.slice(-600)}

请无缝续写本论文的**后三节**（每节 900~1150 字，总计不少于 2800 字）：
- ## ${essayPlan.outline[3] || '四、思想史谱系对话：承继、断裂与同代交锋'}
- ## ${essayPlan.outline[4] || '五、批判性反思：理论盲区、内在悖论与学界论争'}
- ## ${essayPlan.outline[5] || '六、当代回响与结语'}`;

  const essayPart2 = await callLLM(config, part2System, part2User, false);

  const combinedBody = `${essayPart1.trim()}\n\n---\n\n${essayPart2.trim()}`;
  const essay: JournalEssay = {
    title: essayPlan.title,
    subtitle: essayPlan.subtitle,
    abstract: essayPlan.abstract,
    keywords: essayPlan.keywords || [],
    bodyMarkdown: combinedBody,
    references: essayPlan.references || [],
  };

  onProgress({
    stage: 5,
    percent: 100,
    label: '学术纵深档案生成完成',
    detail: `《${stage1.title}》已入库（${stage2.chapters.length} 章精析 · ${stage3.quotes.length} 条金句 · 论文 ${combinedBody.replace(/\s+/g, '').length} 字）`,
  });

  const accents: Monograph['coverAccent'][] = ['cinnabar', 'ultramarine', 'olive', 'ochre'];
  const accent = accents[Math.floor(Math.random() * accents.length)];
  const now = Date.now();
  const id = `mono-${now}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    title: stage1.title || bookTitle,
    originalTitle: stage1.originalTitle || '',
    author: stage1.author || authorHint || '佚名',
    authorOriginal: stage1.authorOriginal,
    publishYear: String(stage1.publishYear || '待考'),
    discipline: normalizeDiscipline(stage1.discipline || disciplineHint || '哲学'),
    subDisciplines: stage1.subDisciplines || [],
    thesisStatement: stage1.thesisStatement,
    estimatedMinutes: Math.max(40, Number(stage1.estimatedMinutes) || 45),
    dispatchDate: new Date().toISOString().slice(0, 10),
    createdAt: now,
    isSeed: false,
    coverAccent: accent,
    overview: stage1.overview,
    authorContext: stage1.authorContext,
    historicalContext: stage1.historicalContext,
    chapters: stage2.chapters || [],
    concepts: (stage3.concepts || []).map((c, idx) => ({ ...c, id: c.id || `${id}-c${idx}` })),
    quotes: (stage3.quotes || []).map((q, idx) => ({ ...q, id: q.id || `${id}-q${idx}` })),
    essay,
    readModules: [],
    readingProgress: 0,
    hasLocalBook: false,
  };
}

export async function testAIConnection(config: AIConfig): Promise<string> {
  const res = await callLLM(
    config,
    '你是一个连通性测试助手。请简短回复。',
    '请仅返回 JSON：{"status":"ok","message":"连接成功"}',
    true
  );
  const parsed = parseJsonSafely<{ status?: string; message?: string }>(res, '连通性测试');
  return parsed.message || 'API 连接测试通过';
}

const HISTORICAL_ERAS = [
  '古希腊、古罗马与古典轴心时代',
  '先秦诸子、两汉经学与魏晋玄学',
  '中世纪、阿拉伯黄金时代与宋明理学',
  '文艺复兴、宗教改革与17-18世纪启蒙运动',
  '19世纪现代性转型、工业革命与古典社会科学奠基期',
  '20世纪上半叶（两次大战、现象学、法兰克福学派与年鉴学派）',
  '20世纪下半叶（结构主义、后结构主义、新史学与文化转向）',
  '21世纪当代人文社科前沿（媒介理论、人类世、技术哲学与全球史）',
];

const CIVILIZATION_TRADITIONS = [
  '欧陆思想传统（德、法、意等）',
  '英美分析与经验传统',
  '中国古典与现当代学术传统',
  '东亚（日本/韩国）与南亚思想传统',
  '俄苏、东欧或拉美与全球南方批判传统',
];

export interface DiscoveredClassic {
  title: string;
  originalTitle: string;
  author: string;
  publishYear: string;
  discipline: Discipline;
  curatorNote: string;
}

/**
 * 从浩瀚人类学术史中随机策展遴选一部未读过的经典学术著作（不局限于任何固定书单）
 */
export async function discoverRandomClassicFromHistory(
  config: AIConfig,
  existingTitles: string[],
  disciplineHint?: Discipline | ''
): Promise<DiscoveredClassic> {
  const randomEra = HISTORICAL_ERAS[Math.floor(Math.random() * HISTORICAL_ERAS.length)];
  const randomTradition =
    CIVILIZATION_TRADITIONS[Math.floor(Math.random() * CIVILIZATION_TRADITIONS.length)];
  const targetDiscipline =
    disciplineHint || ALL_DISCIPLINES[Math.floor(Math.random() * ALL_DISCIPLINES.length)];
  const randomEntropy = Math.floor(Math.random() * 100000);

  const excludeText =
    existingTitles.length > 0
      ? `绝对禁止重复选择以下书库中已有的著作：${existingTitles.slice(0, 80).join('、')}。`
      : '';

  const systemPrompt = `你是视野横跨东西方三千年思想史的顶尖人文社科学术策展人。
你的任务是从浩瀚的人类学术史中随机遴选一部真正具有思想史分量的学术著作，既可以是传世经典，也可以是极具启发性的重要专著（不必每次都选最耳熟能详的那两三本，要展现学术史的广度与惊喜感）。严格输出合法 JSON。`;

  const userPrompt = `请根据以下随机策展坐标，从整个人类学术史中挑选 1 部学术著作：
- 随机熵种子：#${randomEntropy}
- 优先学科领域：${targetDiscipline}
- 优先时代坐标：${randomEra}
- 优先文明传统：${randomTradition}（若该时代与该传统交集较少，可灵活放宽时代或传统，但务必保持高度学术水准与跨学科惊喜感）
${excludeText}

请严格按以下 JSON 输出：
{
  "title": "中文通行书名（不含书名号）",
  "originalTitle": "原著外文书名或古籍原名",
  "author": "作者中文通行译名",
  "publishYear": "初版年份",
  "discipline": "${targetDiscipline}",
  "curatorNote": "一句话策展推荐语（40-70字，说明为何今天值得邂逅这部著作）"
}`;

  const raw = await callLLM(
    { ...config, temperature: Math.max(0.8, config.temperature) },
    systemPrompt,
    userPrompt,
    true
  );
  const parsed = parseJsonSafely<DiscoveredClassic>(raw, '学术史随机策展');
  return {
    ...parsed,
    discipline: normalizeDiscipline(parsed.discipline || targetDiscipline),
  };
}

/**
 * 一步到位：从浩瀚学术史随机遴选 + 三阶段链式生成完整精读档案
 */
export async function generateRandomHistoryMonograph(
  config: AIConfig,
  existingTitles: string[],
  onProgress: (progress: PipelineProgress) => void,
  disciplineHint?: Discipline | ''
): Promise<{ monograph: Monograph; discovered: DiscoveredClassic }> {
  onProgress({
    stage: 1,
    percent: 5,
    label: '学术史随机策展中…',
    detail: '正在跨越古今东西方学术史，为您随机邂逅一部未读过的经典专著…',
  });

  const discovered = await discoverRandomClassicFromHistory(
    config,
    existingTitles,
    disciplineHint
  );

  onProgress({
    stage: 1,
    percent: 12,
    label: `已邂逅《${discovered.title}》`,
    detail: `${discovered.author}（${discovered.publishYear}）· ${discovered.curatorNote}`,
  });

  const monograph = await generateMonographWithPipeline(
    config,
    {
      bookTitle: discovered.title,
      authorHint: discovered.author,
      disciplineHint: discovered.discipline,
    },
    onProgress
  );

  return { monograph, discovered };
}

// ============== v6.0 存量著作按需深度扩写引擎 ==============

export async function deepenChaptersWithAI(
  config: AIConfig,
  monograph: Monograph,
  fullTextExcerpts?: string[]
): Promise<ChapterSummary[]> {
  const ragBlock =
    fullTextExcerpts && fullTextExcerpts.length > 0
      ? `\n用户已上传的原著原文节选参考：\n${fullTextExcerpts.slice(0, 6).join('\n')}`
      : '';

  const systemPrompt = `你是专攻人文社科经典文本细读的权威教授。请将给定著作的逐章精要彻底重构升级为详尽、有文本厚度的学术级逐章精析，严禁泛泛概括。严格输出合法 JSON。`;

  const userPrompt = `著作：《${monograph.title}》（${monograph.originalTitle}），作者：${monograph.author}（${monograph.publishYear}）。
核心命题：${monograph.thesisStatement}
当前章节概览：${monograph.chapters.map((c) => `${c.number} ${c.title}`).join('；')}${ragBlock}

请输出 8~10 个主体章节/卷次的深度精析，严格遵循 JSON 格式：
{
  "chapters": [
    {
      "number": "章节/卷次编号",
      "title": "章节标题",
      "coreArgument": "240-360字深度论证逻辑还原（点明起承转合、反驳对象与核心推论）",
      "keyNodes": ["核心节点1", "核心节点2", "核心节点3", "核心节点4"],
      "textEvidence": "140-220字关键文本细读、典故考证或具体例证剖析"
    }
  ]
}`;

  const raw = await callLLM(config, systemPrompt, userPrompt, true);
  const parsed = parseJsonSafely<Stage2ChaptersOutput>(raw, '逐章深度扩写');
  return parsed.chapters || monograph.chapters;
}

export async function expandQuotesWithAI(
  config: AIConfig,
  monograph: Monograph,
  fullTextExcerpts?: string[]
): Promise<ClassicQuote[]> {
  const existingTexts = monograph.quotes.map((q) => q.text.slice(0, 24)).join('；');
  const ragBlock =
    fullTextExcerpts && fullTextExcerpts.length > 0
      ? `\n原著真实文本参考：\n${fullTextExcerpts.slice(0, 5).join('\n')}`
      : '';

  const systemPrompt = `你是人文社科典籍笺注学者。请为指定著作增补一批绝不重复的高密度原典金句，并为每条金句撰写 140~200 字的深度学术笺注。严格输出合法 JSON。`;

  const userPrompt = `著作：《${monograph.title}》（${monograph.originalTitle}），作者：${monograph.author}。
已有金句开头（严禁重复）：${existingTexts}${ragBlock}

请额外增补 6~8 条极具思想密度的经典原句，严格输出合法 JSON：
{
  "quotes": [
    {
      "id": "q-new-1",
      "text": "经典原句（中文权威译文或原文）",
      "originalText": "外文原文（中文著作可留空）",
      "chapter": "准确出处章节/卷次",
      "commentary": "140-200字深度学术笺注：剖析语境、概念张力与思想史互文"
    }
  ]
}`;

  const raw = await callLLM(config, systemPrompt, userPrompt, true);
  const parsed = parseJsonSafely<{ quotes: ClassicQuote[] }>(raw, '原典金句增补');
  const now = Date.now();
  return (parsed.quotes || []).map((q, idx) => ({
    ...q,
    id: `q-ext-${now}-${idx}`,
  }));
}

export async function expandEssayTo5000PlusWithAI(
  config: AIConfig,
  monograph: Monograph,
  fullTextExcerpts?: string[]
): Promise<string> {
  const currentChars = monograph.essay.bodyMarkdown.replace(/\s+/g, '').length;
  const targetAdd = Math.max(2600, 5600 - currentChars);
  const ragBlock =
    fullTextExcerpts && fullTextExcerpts.length > 0
      ? `\n原著真实文本节选参考：\n${fullTextExcerpts.slice(0, 5).join('\n')}`
      : '';

  const systemPrompt = `你是《哲学研究》《社会学研究》《文艺研究》特邀资深学者。
用户当前已有这篇深度解读论文（约 ${currentChars} 字），希望在不重复原有内容的前提下，为其深度续写扩充 **至少 ${targetAdd} 字** 的高密度学术专论章节，使全文总字数稳超 5500 字并达到顶级权威期刊长文厚度。
写作铁律：
1. 直接输出规范 Markdown（使用 ## 标题分段，例如 ## 深度专论一：原典核心文本的细读与微言大义、## 深度专论二：跨思想史谱系的隐秘对话与学界论战、## 深度专论三：理论边界的再检视与当代重构）；
2. 严禁空洞废话与凑字数，必须有扎实的概念辨析、中外思想家比较与文本例证，总字数务必达到 ${targetAdd} 至 ${targetAdd + 800} 字。`;

  const userPrompt = `著作：《${monograph.title}》（${monograph.author}，${monograph.publishYear}）
论文标题：《${monograph.essay.title}》
当前论文末尾段落：
${monograph.essay.bodyMarkdown.slice(-700)}${ragBlock}

请无缝续写深度增补专论（直接输出 Markdown 正文）：`;

  const extension = await callLLM(config, systemPrompt, userPrompt, false);
  return `${monograph.essay.bodyMarkdown.trim()}\n\n---\n\n${extension.trim()}`;
}


