import {
  AIConfig,
  ChatMessage,
  EntityKind,
  KnowledgeConnection,
  Monograph,
  QuizCard,
} from '../types';
import { callLLM, parseJsonSafely } from './aiPipeline';

export interface FullTextRagContext {
  excerpts?: string[];
  topEntities?: string[];
}

export async function chatWithMonograph(
  config: AIConfig,
  monograph: Monograph,
  allMonographs: Monograph[],
  history: ChatMessage[],
  userMessage: string,
  mode: 'book' | 'library',
  fullTextContext?: FullTextRagContext
): Promise<string> {
  const conceptsList = monograph.concepts
    .map((c) => `- ${c.term}（${c.originalTerm || ''}）：${c.definition}`)
    .join('\n');

  const rawTextBlock =
    fullTextContext &&
    ((fullTextContext.topEntities && fullTextContext.topEntities.length > 0) ||
      (fullTextContext.excerpts && fullTextContext.excerpts.length > 0))
      ? `\n【用户已上传的原著全文深度索引（请优先结合原著真实文本与引述回答）】：\n${
          fullTextContext.topEntities?.length
            ? `- 原著高频涉及的人物与典籍：${fullTextContext.topEntities.slice(0, 35).join('、')}\n`
            : ''
        }${
          fullTextContext.excerpts?.length
            ? `- 原著代表性原文节选：\n${fullTextContext.excerpts
                .slice(0, 6)
                .map((ex, i) => `  [${i + 1}] ${ex}`)
                .join('\n')}`
            : ''
        }`
      : '';

  const otherBooksContext =
    mode === 'library'
      ? `\n【用户本地书库中的其他著作（用于跨书比较与连接）】：\n${allMonographs
          .filter((m) => m.id !== monograph.id)
          .slice(0, 15)
          .map((m) => `- 《${m.title}》（${m.author}，${m.discipline}）：${m.thesisStatement}`)
          .join('\n')}`
      : '';

  const systemPrompt = `你是「格致 · Logos」的专属人文社科学术研读导师。
你正在陪伴读者深度研读《${monograph.title}》（作者：${monograph.author}，${monograph.publishYear}，学科：${monograph.discipline}）。
核心命题：${monograph.thesisStatement}
核心问题意识：${monograph.overview.coreProblem}
核心概念：
${conceptsList}
${rawTextBlock}
${otherBooksContext}

回答规范：
1. 保持学术严谨、逻辑清晰、语言凝练，拒绝空泛鸡汤；
2. 善用概念辨析、具体案例类比和思想史对话来回答问题；
3. 如果处于“跨书库比较”模式，请主动将当前著作与用户书库中的其他著作建立思想对话或对照；
4. 使用规范 Markdown 排版（小标题、列表、引用块）。`;

  const recentHistory = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? '读者' : '导师'}：${m.content}`)
    .join('\n\n');

  const userPrompt = recentHistory
    ? `以下是此前的对话脉络：\n${recentHistory}\n\n读者最新提问：${userMessage}`
    : userMessage;

  return callLLM(config, systemPrompt, userPrompt, false);
}

interface AIConnectionsPayload {
  connections: {
    kind: EntityKind;
    label: string;
    relationNote: string;
  }[];
}

export async function discoverMoreConnectionsWithAI(
  config: AIConfig,
  monograph: Monograph,
  allMonographs: Monograph[]
): Promise<KnowledgeConnection[]> {
  const otherTitles = allMonographs
    .filter((m) => m.id !== monograph.id)
    .map((m) => `《${m.title}》（${m.author}）`)
    .join('、');

  const systemPrompt = `你是精通跨学科思想史的知识图谱专家。请为指定学术著作挖掘高价值的关联人物、核心概念/哲学议题、以及值得对照阅读的关联经典著作。严格输出合法 JSON。`;

  const userPrompt = `目标著作：《${monograph.title}》（${monograph.author}，${monograph.publishYear}，${monograph.discipline}）
核心命题：${monograph.thesisStatement}
用户书库已有其他著作：${otherTitles || '无'}

请挖掘 8~10 条深度知识连接（包含 person 思想家人物、concept 核心议题/概念、book 关联著作；若能与用户书库中已有著作产生思想史隐秘共振，请优先标出）。
严格输出 JSON：
{
  "connections": [
    {
      "kind": "person | concept | book",
      "label": "简短规范名称（书名不带书名号）",
      "relationNote": "一句话说明它与本书的思想史关联、承继或交锋（40-80字）"
    }
  ]
}`;

  const raw = await callLLM(config, systemPrompt, userPrompt, true);
  const parsed = parseJsonSafely<AIConnectionsPayload>(raw, 'AI 深度连接挖掘');
  const now = Date.now();
  return (parsed.connections || []).map((c, idx) => ({
    id: `conn-${monograph.id}-${now}-${idx}`,
    monographId: monograph.id,
    kind: c.kind === 'person' || c.kind === 'book' ? c.kind : 'concept',
    label: c.label.replace(/[《》]/g, '').trim(),
    relationNote: c.relationNote,
    source: 'ai',
    createdAt: now,
  }));
}

interface AIQuizPayload {
  quizzes: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    conceptTag: string;
  }[];
}

export async function generateQuizzesWithAI(
  config: AIConfig,
  monograph: Monograph,
  existingQuestions: string[],
  fullTextContext?: FullTextRagContext
): Promise<QuizCard[]> {
  const systemPrompt = `你是人文社科研究生研讨课教授。请为指定著作编写高质量的深度理解测验题（非死记硬背年份，而是考察核心概念辨析、原著引述脉络、论证逻辑与思想史对话）。严格输出合法 JSON。`;

  const avoid =
    existingQuestions.length > 0
      ? `请避免与以下已有题目重复：${existingQuestions.slice(0, 10).join('；')}`
      : '';

  const rawTextInfo =
    fullTextContext &&
    ((fullTextContext.topEntities && fullTextContext.topEntities.length > 0) ||
      (fullTextContext.excerpts && fullTextContext.excerpts.length > 0))
      ? `\n原著全文高频人物与典籍：${(fullTextContext.topEntities || []).slice(0, 30).join('、')}\n原著节选参考：${(fullTextContext.excerpts || []).slice(0, 4).join(' || ')}`
      : '';

  const userPrompt = `目标著作：《${monograph.title}》（${monograph.author}，${monograph.discipline}）
核心命题：${monograph.thesisStatement}
核心概念：${monograph.concepts.map((c) => `${c.term}(${c.definition})`).join('；')}${rawTextInfo}
${avoid}

请生成 5 道四选一深度学术测验题，严格输出 JSON：
{
  "quizzes": [
    {
      "question": "题干（具备思想深度，考察核心论证）",
      "options": ["选项A", "选项B", "选项C", "选项D"],
      "correctIndex": 0,
      "explanation": "80-130字详尽解析，阐明为何选此项及其他干扰项的误区",
      "conceptTag": "考察的核心概念词"
    }
  ]
}`;

  const raw = await callLLM(config, systemPrompt, userPrompt, true);
  const parsed = parseJsonSafely<AIQuizPayload>(raw, 'AI 测验题生成');
  const now = Date.now();
  return (parsed.quizzes || [])
    .filter((q) => Array.isArray(q.options) && q.options.length === 4)
    .map((q, idx) => ({
      id: `quiz-${monograph.id}-${now}-${idx}`,
      monographId: monograph.id,
      question: q.question,
      options: q.options,
      correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
      explanation: q.explanation,
      conceptTag: q.conceptTag || monograph.discipline,
      repetitions: 0,
      intervalDays: 0,
      easeFactor: 2.5,
      nextReviewAt: now,
      createdAt: now,
    }));
}

// ============== v3.0 费曼答辩评审 ==============

export interface FeynmanEvaluation {
  overallScore: number; // 0-100
  accuracyScore: number;
  logicScore: number;
  depthScore: number;
  verdict: string;
  strengths: string[];
  blindSpots: string[];
  modelAnswer: string;
}

export async function evaluateFeynmanAnswer(
  config: AIConfig,
  monograph: Monograph,
  promptQuestion: string,
  userAnswer: string
): Promise<FeynmanEvaluation> {
  const systemPrompt = `你是人文社科博士论文答辩委员会主席，秉持费曼学习法精神：既看重概念精确度，又看重能否用清晰通透的语言直击问题本质。请严格输出合法 JSON。`;

  const userPrompt = `目标著作：《${monograph.title}》（${monograph.author}，${monograph.discipline}）
核心命题：${monograph.thesisStatement}
核心概念：${monograph.concepts.map((c) => `${c.term}(${c.definition})`).join('；')}

【答辩考题】：${promptQuestion}
【读者的费曼阐述】：${userAnswer}

请对读者的阐述进行严格而富于建设性的学术评审，输出如下 JSON：
{
  "overallScore": 82,
  "accuracyScore": 85,
  "logicScore": 80,
  "depthScore": 78,
  "verdict": "一句话总评（40-70字，精准点评水平与突破口）",
  "strengths": ["亮点1", "亮点2"],
  "blindSpots": ["盲区或可深化之处1", "盲区或可深化之处2"],
  "modelAnswer": "180-260字示范性费曼阐述（兼顾学术精准度与通透表达力）"
}`;

  const raw = await callLLM(config, systemPrompt, userPrompt, true);
  return parseJsonSafely<FeynmanEvaluation>(raw, '费曼答辩评审');
}

// ============== v3.0 跨时空思想史圆桌（Symposium） ==============

export interface SymposiumTurn {
  speaker: string;
  bookTitle: string;
  stanceTag: string;
  speech: string;
}

export interface SymposiumResult {
  topic: string;
  openingFraming: string;
  turns: SymposiumTurn[];
  synthesis: string;
  openQuestion: string;
}

export async function runSymposiumDebate(
  config: AIConfig,
  participants: Monograph[],
  topic: string
): Promise<SymposiumResult> {
  const roster = participants
    .map(
      (m, i) =>
        `${i + 1}. ${m.author}（代表作《${m.title}》，${m.publishYear}，${m.discipline}）\n   核心命题：${m.thesisStatement}\n   标志概念：${m.concepts.map((c) => c.term).join('、')}`
    )
    .join('\n');

  const systemPrompt = `你是《哲学研究》与《纽约客》风格的跨时空思想史圆桌主持人。
你需要让来自不同时代与学科的思想家围绕同一当代议题展开两轮针锋相对的深度交锋：每位发言必须严格忠实于该思想家本人的核心概念、论证风格与思想立场，并明确回应或反驳前一位思想家的观点，严禁脸谱化或空洞套话。严格输出合法 JSON。`;

  const userPrompt = `【圆桌议题】：${topic}
【受邀思想家阵容】：
${roster}

请编排一场思想密度极高的跨时空圆桌辩论（每位思想家发言 2 轮，后一轮必须直接点名回应或反驳其他嘉宾的观点），严格输出以下 JSON：
{
  "topic": "${topic}",
  "openingFraming": "100-150字主持人开场白，点明为何邀请这几位思想家对话以及核心张力所在",
  "turns": [
    {
      "speaker": "思想家姓名",
      "bookTitle": "代表作书名（不含书名号）",
      "stanceTag": "4-8字核心立场标签（如：生存论批判 / 符号权力解构）",
      "speech": "180-260字高密度发言，运用其标志性概念展开论证或交锋"
    }
  ],
  "synthesis": "200-280字圆桌思想综合纪要：提炼各方共识、根本分歧以及留给当代人的启示",
  "openQuestion": "留给读者继续沉思的 1 个终极追问"
}`;

  const raw = await callLLM(config, systemPrompt, userPrompt, true);
  return parseJsonSafely<SymposiumResult>(raw, '跨时空思想史圆桌');
}

