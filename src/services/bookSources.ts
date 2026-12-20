import { BookSourceMirror } from '../types';

export interface PublicDomainResult {
  id: string;
  source: 'Gutendex (Project Gutenberg)' | 'Open Library';
  title: string;
  author: string;
  languages?: string[];
  epubUrl?: string;
  readUrl?: string;
  downloadCount?: number;
}

export async function searchPublicDomainBooks(
  query: string
): Promise<{ results: PublicDomainResult[]; errors: string[] }> {
  const results: PublicDomainResult[] = [];
  const errors: string[] = [];
  const encoded = encodeURIComponent(query.trim());

  const [gutenbergRes, openLibRes] = await Promise.allSettled([
    fetch(`https://gutendex.com/books/?search=${encoded}`),
    fetch(`https://openlibrary.org/search.json?q=${encoded}&limit=8`),
  ]);

  if (gutenbergRes.status === 'fulfilled' && gutenbergRes.value.ok) {
    try {
      const data = await gutenbergRes.value.json();
      const items = Array.isArray(data?.results) ? data.results.slice(0, 6) : [];
      for (const item of items) {
        const formats = item.formats || {};
        const epubUrl =
          formats['application/epub+zip'] ||
          formats['application/epub+zip; charset=utf-8'];
        const readUrl =
          formats['text/html'] ||
          formats['text/plain; charset=utf-8'] ||
          `https://www.gutenberg.org/ebooks/${item.id}`;
        results.push({
          id: `gut-${item.id}`,
          source: 'Gutendex (Project Gutenberg)',
          title: item.title || query,
          author:
            Array.isArray(item.authors) && item.authors.length > 0
              ? item.authors.map((a: { name: string }) => a.name).join(', ')
              : 'Unknown',
          languages: item.languages,
          epubUrl,
          readUrl,
          downloadCount: item.download_count,
        });
      }
    } catch {
      errors.push('Gutendex 响应解析失败');
    }
  } else {
    errors.push('Gutendex 公版书库暂不可达');
  }

  if (openLibRes.status === 'fulfilled' && openLibRes.value.ok) {
    try {
      const data = await openLibRes.value.json();
      const docs = Array.isArray(data?.docs) ? data.docs.slice(0, 6) : [];
      for (const doc of docs) {
        const key = doc.key || '';
        const iaId = Array.isArray(doc.ia) && doc.ia.length > 0 ? doc.ia[0] : null;
        results.push({
          id: `ol-${key || Math.random()}`,
          source: 'Open Library',
          title: doc.title || query,
          author:
            Array.isArray(doc.author_name) && doc.author_name.length > 0
              ? doc.author_name.join(', ')
              : 'Unknown',
          languages: doc.language,
          readUrl: iaId
            ? `https://archive.org/details/${iaId}`
            : `https://openlibrary.org${key}`,
        });
      }
    } catch {
      errors.push('Open Library 响应解析失败');
    }
  } else {
    errors.push('Open Library 暂不可达');
  }

  return { results, errors };
}

export function buildMirrorSearchUrl(mirror: BookSourceMirror, query: string): string {
  const encoded = encodeURIComponent(query.trim());
  if (mirror.urlTemplate.includes('{query}')) {
    return mirror.urlTemplate.replace('{query}', encoded);
  }
  return `${mirror.urlTemplate}${encoded}`;
}
