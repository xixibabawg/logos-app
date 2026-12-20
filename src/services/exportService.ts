import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Monograph, ReadingNote } from '../types';
import { exportFullBackup } from '../db/database';

function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 60) || 'logos_export';
}

export function buildMonographNotesMarkdown(
  monograph: Monograph | null,
  notes: ReadingNote[]
): string {
  const today = new Date().toISOString().slice(0, 10);
  const allTags = Array.from(new Set(notes.flatMap((n) => n.tags)));
  const title = monograph ? monograph.title : '格致 · Logos 全部阅读笔记';
  const author = monograph ? monograph.author : '多作者';
  const discipline = monograph ? monograph.discipline : '跨学科';

  const frontmatter = [
    '---',
    `title: "${title} — 精读笔记"`,
    `book: "${title}"`,
    `author: "${author}"`,
    `discipline: "${discipline}"`,
    `date: ${today}`,
    `source: "格致 · Logos"`,
    `tags: [${allTags.map((t) => `"${t}"`).join(', ')}]`,
    '---',
    '',
  ].join('\n');

  const header = monograph
    ? `# 《${monograph.title}》精读笔记\n\n> **作者**：${monograph.author}（${monograph.publishYear}） · **学科**：${monograph.discipline}\n> **核心命题**：${monograph.thesisStatement}\n\n---\n\n`
    : `# 格致 · Logos 全局学术笔记汇总\n\n> 导出日期：${today} · 共 ${notes.length} 条笔记\n\n---\n\n`;

  const body = notes
    .map((n, idx) => {
      const meta = [
        !monograph ? `**所属著作**：《${n.monographTitle}》（${n.monographAuthor}）` : '',
        n.sectionRef ? `**关联章节**：${n.sectionRef}` : '',
        n.tags.length > 0 ? `**标签**：${n.tags.map((t) => `#${t}`).join(' ')}` : '',
        `**更新时间**：${new Date(n.updatedAt).toLocaleString('zh-CN')}`,
      ]
        .filter(Boolean)
        .join(' | ');

      const quoteBlock = n.quoteRef ? `\n> 「${n.quoteRef}」\n` : '';
      return `## ${idx + 1}. ${n.title || '无题札记'}\n\n${meta}\n${quoteBlock}\n${n.content}\n`;
    })
    .join('\n---\n\n');

  return `${frontmatter}${header}${body}`;
}

export function buildNotesPlainText(monograph: Monograph | null, notes: ReadingNote[]): string {
  const title = monograph ? `《${monograph.title}》精读笔记` : '格致 · Logos 全局学术笔记';
  const lines = [
    title,
    `导出时间：${new Date().toLocaleString('zh-CN')}`,
    '========================================',
    '',
  ];
  notes.forEach((n, idx) => {
    lines.push(`[${idx + 1}] ${n.title || '无题札记'}`);
    lines.push(`著作：《${n.monographTitle}》 / ${n.monographAuthor}（${n.discipline}）`);
    if (n.sectionRef) lines.push(`出处：${n.sectionRef}`);
    if (n.tags.length > 0) lines.push(`标签：${n.tags.join(', ')}`);
    if (n.quoteRef) lines.push(`摘录：「${n.quoteRef}」`);
    lines.push('');
    lines.push(n.content);
    lines.push('\n----------------------------------------\n');
  });
  return lines.join('\n');
}

export async function exportTextFile(
  fileName: string,
  content: string,
  mimeType: string,
  shareTitle: string
): Promise<{ method: 'native' | 'web'; message: string }> {
  const safeName = fileName;

  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: safeName,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: shareTitle,
      text: `${shareTitle}（由「格致 · Logos」导出）`,
      url: written.uri,
      dialogTitle: '保存或分享导出文件',
    });
    return {
      method: 'native',
      message: `已调用系统分享面板导出 ${safeName}`,
    };
  }

  // Web 浏览器回退下载
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return {
    method: 'web',
    message: `已下载文件 ${safeName}`,
  };
}

export async function exportNotesAsMarkdown(
  monograph: Monograph | null,
  notes: ReadingNote[]
) {
  const md = buildMonographNotesMarkdown(monograph, notes);
  const base = monograph ? sanitizeFileName(monograph.title) : 'logos_all_notes';
  const fileName = `${base}_notes_${new Date().toISOString().slice(0, 10)}.md`;
  return exportTextFile(fileName, md, 'text/markdown', `${monograph?.title || '全部'}精读笔记 (Markdown)`);
}

export async function exportNotesAsTxt(monograph: Monograph | null, notes: ReadingNote[]) {
  const txt = buildNotesPlainText(monograph, notes);
  const base = monograph ? sanitizeFileName(monograph.title) : 'logos_all_notes';
  const fileName = `${base}_notes_${new Date().toISOString().slice(0, 10)}.txt`;
  return exportTextFile(fileName, txt, 'text/plain', `${monograph?.title || '全部'}精读笔记 (TXT)`);
}

export async function exportFullDatabaseJson() {
  const payload = await exportFullBackup();
  const json = JSON.stringify(payload, null, 2);
  const fileName = `logos_backup_${new Date().toISOString().slice(0, 10)}.json`;
  return exportTextFile(fileName, json, 'application/json', '格致 · Logos 全量数据备份');
}
