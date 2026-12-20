export interface WikiSummary {
  title: string;
  extract: string;
  thumbnailUrl?: string;
  pageUrl: string;
  lang: 'zh' | 'en';
}

const summaryCache = new Map<string, WikiSummary | null>();

async function queryWiki(term: string, lang: 'zh' | 'en'): Promise<WikiSummary | null> {
  try {
    const clean = term.replace(/[《》]/g, '').trim().replace(/\s+/g, '_');
    if (!clean) return null;
    const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || data.type === 'disambiguation' && !data.extract) return null;
    const pageUrl =
      data?.content_urls?.mobile?.page ||
      data?.content_urls?.desktop?.page ||
      `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(clean)}`;
    return {
      title: data.title || clean,
      extract: data.extract || '',
      thumbnailUrl: data?.thumbnail?.source || data?.originalimage?.source,
      pageUrl,
      lang,
    };
  } catch {
    return null;
  }
}

export async function fetchWikiSummary(term: string): Promise<WikiSummary | null> {
  const key = term.replace(/[《》]/g, '').trim();
  if (!key) return null;
  if (summaryCache.has(key)) return summaryCache.get(key) || null;

  let result = await queryWiki(key, 'zh');
  if (!result) {
    result = await queryWiki(key, 'en');
  }
  summaryCache.set(key, result);
  return result;
}

export function buildExternalAcademicLinks(term: string) {
  const clean = term.replace(/[《》]/g, '').trim();
  const q = encodeURIComponent(clean);
  return {
    wikipedia: `https://zh.wikipedia.org/wiki/Special:Search?search=${q}`,
    google: `https://www.google.com/search?q=${q}`,
    scholar: `https://scholar.google.com/scholar?q=${q}`,
    sep: `https://plato.stanford.edu/search/searcher.py?query=${q}`,
  };
}
