import React, { useEffect, useState } from 'react';

interface ScholarPortraitProps {
  author: string;
  authorOriginal?: string;
  size?: 'sm' | 'md' | 'lg';
}

const portraitCache = new Map<string, string | null>();

async function fetchWikipediaPortrait(query: string, lang: 'en' | 'zh'): Promise<string | null> {
  try {
    const clean = query.trim().replace(/\s+/g, '_');
    const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    return data?.thumbnail?.source || data?.originalimage?.source || null;
  } catch {
    return null;
  }
}

/**
 * 学者肖像组件：
 * 优先自动从 Wikipedia / Wikimedia 拉取真实历史肖像（带典雅人文复古滤镜），
 * 离线或无法匹配时无缝呈现古典版画风格姓名徽章，永不裂图。
 */
export const ScholarPortrait: React.FC<ScholarPortraitProps> = ({
  author,
  authorOriginal,
  size = 'md',
}) => {
  const cacheKey = `${author}|${authorOriginal || ''}`;
  const [imgUrl, setImgUrl] = useState<string | null>(
    portraitCache.has(cacheKey) ? portraitCache.get(cacheKey) || null : null
  );
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
    if (portraitCache.has(cacheKey)) {
      setImgUrl(portraitCache.get(cacheKey) || null);
      return;
    }

    let cancelled = false;
    (async () => {
      let found: string | null = null;
      if (authorOriginal) {
        found = await fetchWikipediaPortrait(authorOriginal, 'en');
      }
      if (!found) {
        found = await fetchWikipediaPortrait(author, 'zh');
      }
      portraitCache.set(cacheKey, found);
      if (!cancelled) {
        setImgUrl(found);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [cacheKey, author, authorOriginal]);

  const sizeClass =
    size === 'sm'
      ? 'h-12 w-12 text-base'
      : size === 'lg'
        ? 'h-24 w-24 text-2xl'
        : 'h-16 w-16 text-xl';

  const initials = author.replace(/[·\s]/g, '').slice(0, 2);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full border-2 border-paper-border bg-gradient-to-br from-[#3E2F28] to-[#1F1A17] shadow-sm dark:border-night-border ${sizeClass}`}
    >
      {imgUrl && !imgError ? (
        <img
          src={imgUrl}
          alt={author}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-top grayscale-[28%] contrast-[1.06] sepia-[14%]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center text-[#F5EFE6]">
          <span className="font-serif font-bold tracking-wider">{initials}</span>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/20" />
    </div>
  );
};
