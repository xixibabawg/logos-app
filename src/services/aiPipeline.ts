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
        max_tokens: 6400,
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

interface Stage2Output {
  chapters: ChapterSummary[];
  concepts: ConceptCard[];
  quotes: ClassicQuote[];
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
    percent: 12,
    label: '阶段 1/3 · 考据元信息与思想史坐标',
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
  "thesisStatement": "一句话高度凝练全书的核心命题（50-90字，具备思想锐度）",
  "estimatedMinutes": 30,
  "overview": {
    "summary": "250-350字完整内容介绍，点明著作的理论骨架与结构推进",
    "coreProblem": "200-300字，深度剖析本书试图解决什么根本问题意识",
    "methodology": "150-220字，阐明作者的方法论创新与论证路径"
  },
  "authorContext": {
    "biography": "200-280字作者生平与关键学术转折",
    "lineage": "180-250字学术师承（上承何人、下启何派）",
    "majorWorks": [
      { "title": "代表作1", "year": "年份", "note": "一句话学术定位" },
      { "title": "代表作2", "year": "年份", "note": "一句话学术定位" },
      { "title": "代表作3", "year": "年份", "note": "一句话学术定位" }
    ],
    "historicalCoordinate": "120-180字总结该书在思想史上的坐标"
  },
  "historicalContext": {
    "eraContext": "180-250字著作诞生时的时代语境与社会文化危机",
    "academicDebates": "180-250字本书直接介入或反驳的核心学术争论",
    "knowledgePosition": "150-220字该书在后续知识史中的接受与论争"
  }
}`;

  const stage1Raw = await callLLM(config, stage1System, stage1User, true);
  const stage1 = parseJsonSafely<Stage1Output>(stage1Raw, '元信息与思想史坐标');

  onProgress({
    stage: 2,
    percent: 42,
    label: '阶段 2/3 · 逐章逻辑解构与概念提炼',
    detail: `已锁定《${stage1.title}》，正在拆解原书章节论证脉络、核心术语卡片与原典金句…`,
  });

  // ============== STAGE 2: 逐章精要、核心概念与原典金句 ==============
  const stage2System = `你是专攻跨学科经典文本细读的学者。请基于给定的著作档案，忠实于原书结构与论证逻辑，生成逐章精要、核心理论概念卡片及原典金句。严格输出合法 JSON。`;

  const stage2User = `著作信息：《${stage1.title}》（${stage1.originalTitle}），作者：${stage1.author}（${stage1.publishYear}），学科：${stage1.discipline}。
核心命题：${stage1.thesisStatement}
核心问题意识：${stage1.overview.coreProblem}

请严格按以下 JSON 结构输出：
{
  "chapters": [
    {
      "number": "章节编号（如 导论 / 第一章 / 第一部分）",
      "title": "章节标题",
      "coreArgument": "提炼本章核心论证逻辑（80-130字，拒绝流水账）",
      "keyNodes": ["关键论证节点1", "关键论证节点2", "关键论证节点3"]
    }
  ],
  "concepts": [
    {
      "id": "c1",
      "term": "核心概念中文名",
      "originalTerm": "外文/原文术语",
      "definition": "精准概念界定（60-100字）",
      "mechanism": "理论运作逻辑与在全书中的功能（80-130字）",
      "contemporaryRelevance": "当代思想或社会现实启示（70-110字）"
    }
  ],
  "quotes": [
    {
      "id": "q1",
      "text": "极具思想密度的经典原句（中文权威译文）",
      "originalText": "原文语句（如为外文著作可附原文，不确定可留空）",
      "chapter": "准确出处章节",
      "commentary": "简明扼要的学术评注（50-80字）"
    }
  ]
}
要求：chapters 需包含 5-7 个主体部分；concepts 需包含 4-5 个核心概念；quotes 需包含 5-6 条高密度金句。`;

  const stage2Raw = await callLLM(config, stage2System, stage2User, true);
  const stage2 = parseJsonSafely<Stage2Output>(stage2Raw, '逐章精要与核心概念');

  onProgress({
    stage: 3,
    percent: 72,
    label: '阶段 3/3 · 撰写权威期刊水准深度解读论文',
    detail: `正在基于全书脉络撰写 3000-4500 字深度学术论文（含思想史对话与批判性反思）…`,
  });

  // ============== STAGE 3: 权威期刊水准深度解读论文 ==============
  const stage3System = `你是《哲学研究》《社会学研究》《文艺研究》级别的资深学者与专栏主笔。
请针对指定学术著作撰写一篇真正具备中文权威期刊水准的深度解读论文。
写作铁律：
1. 严禁空洞赞美与教科书式套话，必须有敏锐的问题意识、概念辨析与思想史对话（明确点出与其他重要思想家或学派的交锋）；
2. 正文字数应在 3000 至 4500 字之间，使用规范的 Markdown 二级标题（## 一、……）、引用块（>）与清晰段落；
3. 结构必须完整包含：引言（问题意识）、核心论点展开与文本细读、思想史对话、批判性反思（指出该书的理论盲区或学界争议）与当代回响；
4. 严格输出合法 JSON（注意将 bodyMarkdown 中的换行符正确转义为 \\n）。`;

  const conceptsSummary = stage2.concepts.map((c) => `${c.term}(${c.originalTerm || ''})`).join('、');
  const stage3User = `请基于以下已构建的著作上下文，撰写权威期刊水准的深度解读论文：
书名：《${stage1.title}》（${stage1.originalTitle}）
作者：${stage1.author}（${stage1.publishYear}）
学科：${stage1.discipline}
核心命题：${stage1.thesisStatement}
学术争论背景：${stage1.historicalContext.academicDebates}
核心概念：${conceptsSummary}

请严格按以下 JSON 结构输出：
{
  "title": "主标题（学术论文规范，如《……：重审……的理论建构与内在张力》）",
  "subtitle": "副标题",
  "abstract": "220-320字中文学术摘要（简明概括问题意识、论证结构与核心结论）",
  "keywords": ["关键词1", "关键词2", "关键词3", "关键词4", "关键词5"],
  "bodyMarkdown": "完整的 Markdown 正文（3000-4500字，包含 ## 一、引言…… 至 ## 五、结语……）",
  "references": [
    "规范中文/外文参考文献1（含作者、书名、译者、出版社、年份）",
    "规范参考文献2",
    "规范参考文献3",
    "规范参考文献4"
  ]
}`;

  const stage3Raw = await callLLM(config, stage3System, stage3User, true);
  const essay = parseJsonSafely<JournalEssay>(stage3Raw, '权威期刊深度解读论文');

  onProgress({
    stage: 3,
    percent: 100,
    label: '精读档案生成完成',
    detail: `《${stage1.title}》7 大模块已全部写入本地书库`,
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
    estimatedMinutes: Number(stage1.estimatedMinutes) || 30,
    dispatchDate: new Date().toISOString().slice(0, 10),
    createdAt: now,
    isSeed: false,
    coverAccent: accent,
    overview: stage1.overview,
    authorContext: stage1.authorContext,
    historicalContext: stage1.historicalContext,
    chapters: stage2.chapters || [],
    concepts: (stage2.concepts || []).map((c, idx) => ({ ...c, id: c.id || `${id}-c${idx}` })),
    quotes: (stage2.quotes || []).map((q, idx) => ({ ...q, id: q.id || `${id}-q${idx}` })),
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

