import {
  AIConfig,
  ChatMessage,
  EntityKind,
  KnowledgeConnection,
  Monograph,
  QuizCard,
} from '../types';
import { callLLM, parseJsonSafely } from './aiPipeline';

export async function chatWithMonograph(
  config: AIConfig,
  monograph: Monograph,
  allMonographs: Monograph[],
  history: ChatMessage[],
  userMessage: string,
  mode: 'book' | 'library'
): Promise<string> {
  const conceptsList = monograph.concepts
    .map((c) => `- ${c.term}（${c.originalTerm || ''}）：${c.definition}`)
    .join('\n');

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
  existingQuestions: string[]
): Promise<QuizCard[]> {
  const systemPrompt = `你是人文社科研究生研讨课教授。请为指定著作编写高质量的深度理解测验题（非死记硬背年份，而是考察核心概念辨析、论证逻辑与思想史对话）。严格输出合法 JSON。`;

  const avoid =
    existingQuestions.length > 0
      ? `请避免与以下已有题目重复：${existingQuestions.slice(0, 10).join('；')}`
      : '';

  const userPrompt = `目标著作：《${monograph.title}》（${monograph.author}，${monograph.discipline}）
核心命题：${monograph.thesisStatement}
核心概念：${monograph.concepts.map((c) => `${c.term}(${c.definition})`).join('；')}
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
