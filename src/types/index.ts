export type Discipline =
  | '哲学'
  | '社会学'
  | '人类学'
  | '历史学'
  | '艺术学'
  | '美学'
  | '心理学'
  | '文学理论'
  | '政治哲学'
  | '科学史';

export const ALL_DISCIPLINES: Discipline[] = [
  '哲学',
  '社会学',
  '人类学',
  '历史学',
  '艺术学',
  '美学',
  '心理学',
  '文学理论',
  '政治哲学',
  '科学史',
];

export type DeepDiveModuleKey =
  | 'overview'
  | 'author'
  | 'background'
  | 'chapters'
  | 'concepts'
  | 'quotes'
  | 'essay';

export interface MonographOverview {
  summary: string;
  coreProblem: string;
  methodology: string;
}

export interface AuthorContext {
  biography: string;
  lineage: string;
  majorWorks: { title: string; year: string; note: string }[];
  historicalCoordinate: string;
}

export interface HistoricalContext {
  eraContext: string;
  academicDebates: string;
  knowledgePosition: string;
}

export interface ChapterSummary {
  number: string;
  title: string;
  coreArgument: string;
  keyNodes: string[];
  textEvidence?: string;
}

export interface ConceptCard {
  id: string;
  term: string;
  originalTerm?: string;
  definition: string;
  mechanism: string;
  contemporaryRelevance: string;
}

export interface ClassicQuote {
  id: string;
  text: string;
  originalText?: string;
  chapter: string;
  commentary: string;
}

export interface JournalEssay {
  title: string;
  subtitle?: string;
  abstract: string;
  keywords: string[];
  bodyMarkdown: string;
  references: string[];
}

export interface Monograph {
  id: string;
  title: string;
  originalTitle: string;
  author: string;
  authorOriginal?: string;
  publishYear: string;
  discipline: Discipline;
  subDisciplines?: string[];
  thesisStatement: string;
  estimatedMinutes: number;
  dispatchDate: string; // YYYY-MM-DD
  createdAt: number;
  isSeed?: boolean;
  coverAccent?: 'cinnabar' | 'ultramarine' | 'olive' | 'ochre';
  overview: MonographOverview;
  authorContext: AuthorContext;
  historicalContext: HistoricalContext;
  chapters: ChapterSummary[];
  concepts: ConceptCard[];
  quotes: ClassicQuote[];
  essay: JournalEssay;
  readModules: DeepDiveModuleKey[];
  readingProgress: number; // 0 - 100
  hasLocalBook?: boolean;
}

export interface BookFile {
  monographId: string;
  fileName: string;
  fileType: 'epub' | 'pdf';
  data: ArrayBuffer;
  fileSize: number;
  addedAt: number;
  lastLocation?: string; // EPUB CFI or PDF page string
  progressPercent?: number;
  indexedAt?: number;
  indexedChars?: number;
  sampleExcerpts?: string[];
}

export interface BookHighlight {
  id: string;
  monographId: string;
  cfiRange: string;
  text: string;
  color: 'amber' | 'cinnabar' | 'ultramarine';
  chapterLabel?: string;
  noteId?: string;
  createdAt: number;
}

export interface ReadingNote {
  id: string;
  monographId: string;
  monographTitle: string;
  monographAuthor: string;
  discipline: Discipline;
  title: string;
  content: string; // Markdown
  tags: string[];
  sectionRef?: string;
  quoteRef?: string;
  highlightId?: string;
  createdAt: number;
  updatedAt: number;
}

export type AIProvider = 'openai' | 'deepseek' | 'gemini' | 'claude' | 'custom';

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
  temperature: number;
  autoDailyDispatch?: boolean;
}

export interface BookSourceMirror {
  id: string;
  name: string;
  description: string;
  urlTemplate: string; // uses {query}
  enabled: boolean;
}

export type ReaderTheme = 'paper' | 'sepia' | 'night';

export interface ReaderPreferences {
  fontSize: number; // 14 - 26
  lineHeight: number; // 1.4 - 2.2
  theme: ReaderTheme;
}

export interface CanonEntry {
  id: string;
  title: string;
  originalTitle: string;
  author: string;
  publishYear: string;
  discipline: Discipline;
  tagline: string;
}

export interface PipelineProgress {
  stage: 1 | 2 | 3 | 4 | 5;
  percent: number;
  label: string;
  detail: string;
}

export type TabKey = 'daily' | 'library' | 'notes' | 'settings';

// ============== Recall 级知识增强模型 ==============

export type RecallToolTab = 'chat' | 'connections' | 'quiz' | 'graph';

export interface ChatMessage {
  id: string;
  monographId: string;
  role: 'user' | 'assistant';
  content: string;
  mode: 'book' | 'library';
  createdAt: number;
}

export type EntityKind = 'person' | 'concept' | 'book';

export interface KnowledgeConnection {
  id: string;
  monographId: string;
  kind: EntityKind;
  label: string;
  relationNote: string;
  mentionCount?: number;
  source: 'auto' | 'ai' | 'note' | 'fulltext';
  createdAt: number;
}

export interface AggregatedEntity {
  key: string;
  kind: EntityKind;
  label: string;
  count: number;
  totalMentions?: number;
  monographIds: string[];
  relationNotes: { monographId: string; monographTitle: string; note: string }[];
}

export interface QuizCard {
  id: string;
  monographId: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  conceptTag: string;
  // SM-2 遗忘曲线间隔重复字段
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number;
  lastReviewedAt?: number;
  createdAt: number;
}

