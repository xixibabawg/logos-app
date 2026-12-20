import ePub from 'epubjs';
import { KnowledgeConnection } from '../types';

/**
 * 扩展古今中外 180+ 位核心思想家、史学家、文学家与美学大家词库
 * （专门强化《管锥编》等中西贯通巨著常见引述人物）
 */
export const EXTENDED_SCHOLARS = [
  // 中国先秦至明清
  '孔子', '孟子', '荀子', '老子', '庄子', '列子', '墨子', '韩非子', '屈原',
  '左丘明', '司马迁', '班固', '董仲舒', '扬雄', '王充', '郑玄', '王弼', '郭象',
  '嵇康', '阮籍', '陶渊明', '刘勰', '钟嵘', '颜之推', '韩愈', '柳宗元',
  '白居易', '杜甫', '李白', '苏轼', '欧阳修', '朱熹', '陆九渊', '严羽',
  '王阳明', '王守仁', '李贽', '黄宗羲', '顾炎武', '王夫之', '袁枚', '章学诚',
  '纪昀', '段玉裁', '王念孙', '龚自珍', '王国维', '陈寅恪', '钱锺书', '鲁迅',
  '胡适', '梁启超', '费孝通', '李泽厚', '汤用彤', '冯友兰', '牟宗三',
  // 古希腊罗马与中世纪
  '荷马', '赫西俄德', '巴门尼德', '赫拉克利特', '苏格拉底', '柏拉图', '亚里士多德',
  '伊壁鸠鲁', '西塞罗', '卢克莱修', '维吉尔', '贺拉斯', '奥维德', '塞涅卡',
  '普鲁塔克', '朗吉努斯', '普罗提诺', '奥古斯丁', '阿奎那', '但丁', '薄伽丘', '彼特拉克',
  // 文艺复兴、启蒙与19世纪西方
  '伊拉斯谟', '马基雅维利', '蒙田', '莎士比亚', '培根', '霍布斯', '笛卡尔',
  '帕斯卡', '斯宾诺莎', '洛克', '莱布尼茨', '维柯', '孟德斯鸠', '伏尔泰',
  '休谟', '卢梭', '狄德罗', '莱辛', '康德', '赫尔德', '歌德', '席勒',
  '黑格尔', '谢林', '荷尔德林', '柯勒律治', '华兹华斯', '叔本华', '托克维尔',
  '克尔凯郭尔', '马克思', '恩格斯', '布克哈特', '波德莱尔', '福楼拜', '托尔斯泰',
  '陀思妥耶夫斯基', '尼采', '狄尔泰', '弗雷泽', '涂尔干', '齐美尔', '韦伯',
  '索绪尔', '弗洛伊德', '胡塞尔', '柏格森', '克罗齐', '普鲁斯特', '瓦莱里',
  // 20世纪至当代跨学科大家
  '卡西尔', '马塞尔·莫斯', '荣格', '卢卡奇', '维特根斯坦', '海德格尔', '本雅明',
  '巴赫金', '奥尔巴赫', '葛兰西', '波兰尼', '霍克海默', '阿多诺', '马尔库塞',
  '弗洛姆', '波普尔', '拉康', '萨特', '阿伦特', '梅洛-庞蒂', '列维-斯特劳斯',
  '伽达默尔', '布罗代尔', '贡布里希', '帕诺夫斯基', '列维纳斯', '罗兰·巴特',
  '阿尔都塞', '戈夫曼', '库恩', '汤普森', '格尔茨', '福柯', '哈贝马斯',
  '鲍德里亚', '布尔迪厄', '德里达', '利奥塔', '德勒兹', '瓜塔里', '鲍曼',
  '贝克', '安德森', '萨义德', '斯皮瓦克', '霍米·巴巴', '阿甘本', '齐泽克',
  '拉图尔', '巴特勒', '约翰·伯格', '苏珊·桑塔格', '麦克卢汉', '罗尔斯',
  '诺齐克', '森', '卡尼曼', '金茨堡', '孔飞力', '史景迁',
];

export interface FullTextIndexResult {
  connections: KnowledgeConnection[];
  sampleExcerpts: string[];
  totalCharsScanned: number;
  booksFoundCount: number;
  personsFoundCount: number;
}

function extractContextSnippet(text: string, keyword: string): string {
  const idx = text.indexOf(keyword);
  if (idx === -1) return '';
  const start = Math.max(0, idx - 28);
  const end = Math.min(text.length, idx + keyword.length + 52);
  const raw = text.slice(start, end).replace(/\s+/g, ' ').trim();
  return `${start > 0 ? '…' : ''}${raw}${end < text.length ? '…' : ''}`;
}

function mineEntitiesFromRawText(
  monographId: string,
  monographTitle: string,
  fullText: string,
  sampleExcerpts: string[]
): FullTextIndexResult {
  const now = Date.now();
  const bookCounts = new Map<string, { count: number; snippet: string }>();
  const personCounts = new Map<string, { count: number; snippet: string }>();

  // 1. 提取原著全部《典籍/书名》引用及频次
  const bookRegex = /《([^《》\n\r\t，。；：！？、“”‘’（）()]{2,18})》/g;
  let match: RegExpExecArray | null;
  while ((match = bookRegex.exec(fullText)) !== null) {
    const title = match[1].trim();
    if (!title || title === monographTitle || /^\d+$/.test(title)) continue;
    const prev = bookCounts.get(title);
    if (prev) {
      prev.count += 1;
    } else {
      bookCounts.set(title, {
        count: 1,
        snippet: extractContextSnippet(fullText, `《${title}》`),
      });
    }
  }

  // 2. 扫描 180+ 古今中外学者词库在原著中的出现频次与原文例句
  for (const scholar of EXTENDED_SCHOLARS) {
    let idx = fullText.indexOf(scholar);
    if (idx === -1) continue;
    let count = 0;
    const firstSnippet = extractContextSnippet(fullText, scholar);
    while (idx !== -1) {
      count += 1;
      idx = fullText.indexOf(scholar, idx + scholar.length);
      if (count >= 999) break;
    }
    personCounts.set(scholar, { count, snippet: firstSnippet });
  }

  const connections: KnowledgeConnection[] = [];

  // 保留前 80 部高频引书（按出现频次降序）
  const topBooks = Array.from(bookCounts.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 80);

  topBooks.forEach(([title, info], i) => {
    connections.push({
      id: `ft-book-${monographId}-${i}-${title}`,
      monographId,
      kind: 'book',
      label: title,
      relationNote: `原著全文共引述 ${info.count} 次 · 原文：「${info.snippet}」`,
      mentionCount: info.count,
      source: 'fulltext',
      createdAt: now,
    });
  });

  // 保留前 60 位高频思想家/人物（按出现频次降序）
  const topPersons = Array.from(personCounts.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 60);

  topPersons.forEach(([person, info], i) => {
    connections.push({
      id: `ft-person-${monographId}-${i}-${person}`,
      monographId,
      kind: 'person',
      label: person,
      relationNote: `原著全文共提及 ${info.count} 次 · 原文：「${info.snippet}」`,
      mentionCount: info.count,
      source: 'fulltext',
      createdAt: now,
    });
  });

  return {
    connections,
    sampleExcerpts,
    totalCharsScanned: fullText.length,
    booksFoundCount: topBooks.length,
    personsFoundCount: topPersons.length,
  };
}

/**
 * 解析本地导入的 EPUB 原著全文，挖掘全部人物、引书及 RAG 文本切片
 */
export async function indexUploadedBookFile(
  monographId: string,
  monographTitle: string,
  fileType: 'epub' | 'pdf',
  data: ArrayBuffer
): Promise<FullTextIndexResult> {
  if (fileType === 'pdf') {
    // 轻量尝试提取未压缩 PDF 字符串中的可见中文/书名，防止重型 PDF.js worker 在移动端卡死
    const decoder = new TextDecoder('utf-8', { fatal: false });
    const rawSample = decoder.decode(data.slice(0, Math.min(data.byteLength, 2 * 1024 * 1024)));
    const result = mineEntitiesFromRawText(monographId, monographTitle, rawSample, []);
    return result;
  }

  // EPUB 全文解析：遍历 spine 章节提取纯文本
  const cloned = data.slice(0);
  const book = ePub(cloned);
  await book.ready;

  const spineItems: Array<{ href: string; load: (req: unknown) => Promise<Document> }> = [];
  // epubjs spine.each 遍历所有文档项
  (book.spine as unknown as { each: (fn: (item: { href: string; load: (req: unknown) => Promise<Document> }) => void) => void }).each(
    (item) => {
      if (item && item.href) spineItems.push(item);
    }
  );

  const textParts: string[] = [];
  const sampleExcerpts: string[] = [];
  let totalChars = 0;
  const MAX_CHARS = 900_000; // 最多扫描 90 万字（足以覆盖《管锥编》全书或绝大部分学术巨著）
  const maxChapters = Math.min(spineItems.length, 160);

  for (let i = 0; i < maxChapters && totalChars < MAX_CHARS; i++) {
    const item = spineItems[i];
    try {
      const doc = await item.load(book.load.bind(book));
      const bodyText =
        doc?.body?.textContent ||
        (doc as unknown as { documentElement?: { textContent?: string } })?.documentElement
          ?.textContent ||
        '';
      const cleaned = bodyText.replace(/\s+/g, ' ').trim();
      if (cleaned.length > 40) {
        textParts.push(cleaned);
        totalChars += cleaned.length;
        // 均匀抽取最多 24 条原著代表性段落作为本地 RAG 语料
        if (sampleExcerpts.length < 24 && cleaned.length > 120) {
          sampleExcerpts.push(cleaned.slice(0, 320));
        }
      }
    } catch {
      // 跳过损坏或纯图片章节
    }
  }

  try {
    book.destroy();
  } catch {
    // ignore
  }

  const fullText = textParts.join('\n');
  return mineEntitiesFromRawText(monographId, monographTitle, fullText, sampleExcerpts);
}
