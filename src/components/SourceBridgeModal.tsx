import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  FileUp,
  Globe,
  Loader2,
  Search,
  Settings2,
  X,
} from 'lucide-react';
import { BookSourceMirror, Monograph } from '../types';
import {
  PublicDomainResult,
  buildMirrorSearchUrl,
  searchPublicDomainBooks,
} from '../services/bookSources';

interface SourceBridgeModalProps {
  monograph: Monograph;
  mirrors: BookSourceMirror[];
  onClose: () => void;
  onImportLocalFile: (file: File) => Promise<void>;
  onGoSettings: () => void;
}

export const SourceBridgeModal: React.FC<SourceBridgeModalProps> = ({
  monograph,
  mirrors,
  onClose,
  onImportLocalFile,
  onGoSettings,
}) => {
  const [searchQuery, setSearchQuery] = useState(
    monograph.originalTitle || `${monograph.title} ${monograph.author}`
  );
  const [loadingPD, setLoadingPD] = useState(false);
  const [pdResults, setPdResults] = useState<PublicDomainResult[]>([]);
  const [pdErrors, setPdErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const runPublicDomainSearch = async (q: string) => {
    if (!q.trim()) return;
    setLoadingPD(true);
    setPdErrors([]);
    try {
      const { results, errors } = await searchPublicDomainBooks(q);
      setPdResults(results);
      setPdErrors(errors);
    } finally {
      setLoadingPD(false);
    }
  };

  useEffect(() => {
    runPublicDomainSearch(monograph.originalTitle || monograph.title);
  }, [monograph.id]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // 重置 input 值，确保下次选择同一文件仍能触发 onChange
    e.target.value = '';
    if (!file) return;

    setImportError(null);
    setImporting(true);
    try {
      await onImportLocalFile(file);
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : '无法读取该文件。若来自 Google 云端硬盘，请确认网络可访问云端，或先将该书下载至手机本地「下载」目录后再导入。'
      );
    } finally {
      setImporting(false);
    }
  };

  const enabledMirrors = mirrors.filter((m) => m.enabled);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-paper-border bg-paper p-5 shadow-2xl dark:border-night-border dark:bg-night sm:rounded-2xl pb-safe">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-lg font-bold text-ink dark:text-night-text">
              原著获取中心 · Source Bridge
            </h2>
            <p className="text-xs text-ink-subtle dark:text-night-muted">
              为《{monograph.title}》关联本地原著或检索公版/外部书源
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-subtle hover:bg-paper-warm dark:hover:bg-night-elevated"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 路径 3（置顶最常用）：本地导入绑定 */}
        <section className="mb-5 rounded-xl border-2 border-dashed border-cinnabar/40 bg-cinnabar-soft/50 p-4 dark:border-[#D97A66]/40 dark:bg-cinnabar/10">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink dark:text-night-text">
                <FileUp className="h-4 w-4 text-cinnabar dark:text-[#D97A66]" />
                本地导入并永久绑定（EPUB / PDF）
              </h3>
              <p className="mt-1 text-xs text-ink-muted dark:text-night-muted">
                从手机本地存储选择已下载的原著文件，导入后立即在内置阅读器中阅读并支持划线记笔记。
              </p>
            </div>
            <button
              type="button"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0 rounded-xl bg-cinnabar px-4 py-2.5 text-xs font-medium text-paper shadow-sm transition hover:bg-cinnabar-light disabled:opacity-60"
            >
              {importing ? '导入中…' : '选择文件'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="*/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
          <p className="mt-2 text-[11px] text-ink-subtle dark:text-night-muted">
            支持 EPUB / PDF（自动识别文件头，不依赖后缀；若从 Google 云端硬盘导入失败，请先下载到手机本地再选择）。
          </p>
          {importError && <p className="mt-2 text-xs text-red-700 dark:text-red-400">{importError}</p>}
        </section>

        {/* 路径 1：公版书直连检索 */}
        <section className="mb-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-muted dark:text-night-muted">
              <Globe className="h-3.5 w-3.5 text-ultramarine dark:text-blue-300" />
              一、公版书库直连检索（Open Library &amp; Gutendex）
            </h3>
          </div>

          <div className="mb-2.5 flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && runPublicDomainSearch(searchQuery)}
              placeholder="输入英文原名或书名检索公版资源…"
              className="flex-1 rounded-xl border border-paper-border bg-paper-card px-3 py-2 text-xs text-ink focus:border-cinnabar focus:outline-none dark:border-night-border dark:bg-night-surface dark:text-night-text"
            />
            <button
              type="button"
              onClick={() => runPublicDomainSearch(searchQuery)}
              disabled={loadingPD}
              className="inline-flex items-center gap-1 rounded-xl border border-paper-border bg-paper-card px-3 py-2 text-xs font-medium text-ink dark:border-night-border dark:bg-night-surface dark:text-night-text"
            >
              {loadingPD ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              检索
            </button>
          </div>

          {loadingPD ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-paper-border bg-paper-card py-6 text-xs text-ink-subtle dark:border-night-border dark:bg-night-surface">
              <Loader2 className="h-4 w-4 animate-spin" />
              正在连接 Project Gutenberg 与 Open Library…
            </div>
          ) : pdResults.length > 0 ? (
            <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
              {pdResults.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-paper-border bg-paper-card p-3 dark:border-night-border dark:bg-night-surface"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-xs font-semibold text-ink dark:text-night-text">
                      {r.title}
                    </p>
                    <p className="truncate text-[11px] text-ink-subtle dark:text-night-muted">
                      {r.author} · {r.source}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    {r.epubUrl && (
                      <a
                        href={r.epubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-ultramarine/10 px-2.5 py-1 text-[11px] font-medium text-ultramarine dark:bg-ultramarine/25 dark:text-blue-300"
                      >
                        下载 EPUB
                      </a>
                    )}
                    {r.readUrl && (
                      <a
                        href={r.readUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 rounded-lg border border-paper-border px-2 py-1 text-[11px] text-ink-muted dark:border-night-border dark:text-night-muted"
                      >
                        浏览
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-paper-border bg-paper-card p-3.5 text-xs text-ink-subtle dark:border-night-border dark:bg-night-surface">
              未检索到匹配公版电子书（部分现当代著作仍受版权保护，可尝试下方外部书源或直接导入本地文件）。
              {pdErrors.length > 0 && <p className="mt-1 text-[11px] text-amber-700">{pdErrors.join('；')}</p>}
            </div>
          )}
        </section>

        {/* 路径 2：外部书源一键检索 */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-muted dark:text-night-muted">
              <BookOpen className="h-3.5 w-3.5 text-cinnabar dark:text-[#D97A66]" />
              二、外部书源一键检索（支持自定义镜像）
            </h3>
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoSettings();
              }}
              className="inline-flex items-center gap-1 text-[11px] text-ultramarine dark:text-blue-300"
            >
              <Settings2 className="h-3 w-3" />
              管理镜像域名
            </button>
          </div>

          <div className="space-y-2">
            {enabledMirrors.map((mirror) => {
              const targetUrl = buildMirrorSearchUrl(
                mirror,
                `${monograph.title} ${monograph.author}`
              );
              return (
                <a
                  key={mirror.id}
                  href={targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-paper-border bg-paper-card p-3 transition hover:border-cinnabar/50 dark:border-night-border dark:bg-night-surface"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink dark:text-night-text">
                      {mirror.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-ink-subtle dark:text-night-muted">
                      {mirror.description}
                    </p>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-ink-subtle" />
                </a>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
