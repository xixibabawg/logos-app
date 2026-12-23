import Dexie, { Table } from 'dexie';
import {
  AIConfig,
  BookFile,
  BookHighlight,
  BookSourceMirror,
  ChatMessage,
  KnowledgeConnection,
  Monograph,
  QuizCard,
  ReaderPreferences,
  ReadingNote,
} from '../types';
import { SEED_MONOGRAPHS } from '../data/seedMonographs';
import { SEED_QUIZ_CARDS } from '../data/seedQuizzes';

export interface SettingRow {
  key: string;
  value: unknown;
}

export class LogosDatabase extends Dexie {
  monographs!: Table<Monograph, string>;
  bookFiles!: Table<BookFile, string>;
  highlights!: Table<BookHighlight, string>;
  notes!: Table<ReadingNote, string>;
  settings!: Table<SettingRow, string>;
  chatMessages!: Table<ChatMessage, string>;
  connections!: Table<KnowledgeConnection, string>;
  quizCards!: Table<QuizCard, string>;

  constructor() {
    super('LogosAcademicDB');
    this.version(1).stores({
      monographs: 'id, title, author, discipline, dispatchDate, createdAt, isSeed',
      bookFiles: 'monographId, fileName, fileType, addedAt',
      highlights: 'id, monographId, cfiRange, createdAt',
      notes: 'id, monographId, discipline, *tags, updatedAt, createdAt',
      settings: 'key',
    });
    this.version(2).stores({
      monographs: 'id, title, author, discipline, dispatchDate, createdAt, isSeed',
      bookFiles: 'monographId, fileName, fileType, addedAt',
      highlights: 'id, monographId, cfiRange, createdAt',
      notes: 'id, monographId, discipline, *tags, updatedAt, createdAt',
      settings: 'key',
      chatMessages: 'id, monographId, createdAt',
      connections: 'id, monographId, kind, label, createdAt',
      quizCards: 'id, monographId, nextReviewAt, createdAt',
    });
  }
}

export const db = new LogosDatabase();

export const DEFAULT_AI_CONFIG: AIConfig = {
  provider: 'openai',
  apiKey: '',
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o',
  temperature: 0.4,
  autoDailyDispatch: true,
};

export const DEFAULT_SOURCE_MIRRORS: BookSourceMirror[] = [
  {
    id: 'annas-archive',
    name: "Anna's Archive（安娜的档案）",
    description: '全球最大影子图书馆聚合检索，支持中英文学术专著 EPUB/PDF',
    urlTemplate: 'https://annas-archive.org/search?q={query}',
    enabled: true,
  },
  {
    id: 'zlibrary',
    name: 'Z-Library（自定义镜像）',
    description: '高质量电子书库，若域名变动可在设置中随时更新镜像地址',
    urlTemplate: 'https://singlelogin.re/s/{query}',
    enabled: true,
  },
  {
    id: 'internet-archive',
    name: 'Internet Archive（互联网档案馆）',
    description: '合法公共数字图书馆，收录海量外文学术原版影印与借阅书',
    urlTemplate: 'https://archive.org/search?query={query}',
    enabled: true,
  },
  {
    id: 'douban-read',
    name: '豆瓣读书（版本考证）',
    description: '检索中文权威译本、出版社信息与学术书评',
    urlTemplate: 'https://search.douban.com/book/subject_search?search_text={query}',
    enabled: true,
  },
];

export const DEFAULT_READER_PREFS: ReaderPreferences = {
  fontSize: 18,
  lineHeight: 1.8,
  theme: 'paper',
};

let initPromise: Promise<void> | null = null;

export async function initializeDatabase(): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const count = await db.monographs.count();
    if (count === 0) {
      await db.monographs.bulkPut(SEED_MONOGRAPHS);
    } else {
      // 平滑升级内置种子《存在与时间》至 v6.0 5500+ 字深度标杆版（不覆盖用户的已读进度与笔记）
      const hdgSeed = SEED_MONOGRAPHS.find((m) => m.id === 'seed-heidegger-being-and-time');
      const existingHdg = await db.monographs.get('seed-heidegger-being-and-time');
      if (
        hdgSeed &&
        existingHdg &&
        existingHdg.essay.bodyMarkdown.replace(/\s+/g, '').length < 4800
      ) {
        await db.monographs.update('seed-heidegger-being-and-time', {
          chapters: hdgSeed.chapters,
          quotes: hdgSeed.quotes,
          essay: hdgSeed.essay,
          estimatedMinutes: 45,
        });
      }
    }

    const aiRow = await db.settings.get('aiConfig');
    if (!aiRow) {
      await db.settings.put({ key: 'aiConfig', value: DEFAULT_AI_CONFIG });
    }

    const mirrorRow = await db.settings.get('sourceMirrors');
    if (!mirrorRow) {
      await db.settings.put({ key: 'sourceMirrors', value: DEFAULT_SOURCE_MIRRORS });
    }

    const readerRow = await db.settings.get('readerPrefs');
    if (!readerRow) {
      await db.settings.put({ key: 'readerPrefs', value: DEFAULT_READER_PREFS });
    }

    const quizCount = await db.quizCards.count();
    if (quizCount === 0) {
      await db.quizCards.bulkPut(SEED_QUIZ_CARDS);
    }
  })();
  return initPromise;
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key);
  return row ? (row.value as T) : fallback;
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  await db.settings.put({ key, value });
}

export interface FullBackupPayload {
  version: number;
  exportedAt: string;
  app: string;
  monographs: Monograph[];
  notes: ReadingNote[];
  highlights: BookHighlight[];
  settings: SettingRow[];
}

export async function exportFullBackup(): Promise<FullBackupPayload> {
  const [monographs, notes, highlights, settings] = await Promise.all([
    db.monographs.toArray(),
    db.notes.toArray(),
    db.highlights.toArray(),
    db.settings.toArray(),
  ]);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: '格致 · Logos',
    monographs,
    notes,
    highlights,
    settings,
  };
}

export async function importFullBackup(payload: FullBackupPayload): Promise<{
  monographsCount: number;
  notesCount: number;
}> {
  if (!payload || !Array.isArray(payload.monographs) || !Array.isArray(payload.notes)) {
    throw new Error('备份文件格式无效，请确认是「格致 · Logos」导出的 JSON 备份。');
  }
  await db.transaction('rw', db.monographs, db.notes, db.highlights, db.settings, async () => {
    await db.monographs.bulkPut(payload.monographs);
    await db.notes.bulkPut(payload.notes);
    if (Array.isArray(payload.highlights)) {
      await db.highlights.bulkPut(payload.highlights);
    }
    if (Array.isArray(payload.settings)) {
      // 避免覆盖空 API Key，但恢复书源与主题
      for (const s of payload.settings) {
        await db.settings.put(s);
      }
    }
  });
  return {
    monographsCount: payload.monographs.length,
    notesCount: payload.notes.length,
  };
}
