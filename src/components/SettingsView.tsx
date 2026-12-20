import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Moon,
  Plus,
  Save,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { AIConfig, AIProvider, BookSourceMirror } from '../types';
import { PROVIDER_PRESETS, testAIConnection } from '../services/aiPipeline';
import { exportFullDatabaseJson } from '../services/exportService';
import { FullBackupPayload, importFullBackup } from '../db/database';

interface SettingsViewProps {
  aiConfig: AIConfig;
  mirrors: BookSourceMirror[];
  isDark: boolean;
  onSaveAIConfig: (cfg: AIConfig) => Promise<void>;
  onSaveMirrors: (mirrors: BookSourceMirror[]) => Promise<void>;
  onToggleTheme: () => void;
  onDataRestored: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  aiConfig,
  mirrors,
  isDark,
  onSaveAIConfig,
  onSaveMirrors,
  onToggleTheme,
  onDataRestored,
  onToast,
}) => {
  const [draftAI, setDraftAI] = useState<AIConfig>(aiConfig);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testMsg, setTestMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [draftMirrors, setDraftMirrors] = useState<BookSourceMirror[]>(mirrors);
  const [newMirrorName, setNewMirrorName] = useState('');
  const [newMirrorUrl, setNewMirrorUrl] = useState('');

  const restoreInputRef = useRef<HTMLInputElement>(null);

  const handleProviderChange = (provider: AIProvider) => {
    const preset = PROVIDER_PRESETS[provider];
    setDraftAI({
      ...draftAI,
      provider,
      baseUrl: preset.baseUrl,
      model: preset.defaultModel,
    });
    setTestMsg(null);
  };

  const handleSaveAI = async () => {
    await onSaveAIConfig(draftAI);
    onToast('AI 引擎配置已保存至本地设备');
  };

  const handleTestAI = async () => {
    setTesting(true);
    setTestMsg(null);
    try {
      const msg = await testAIConnection(draftAI);
      setTestMsg({ ok: true, text: msg });
    } catch (err) {
      setTestMsg({
        ok: false,
        text: err instanceof Error ? err.message : '连接测试失败',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleMirrorUpdate = async (updated: BookSourceMirror[]) => {
    setDraftMirrors(updated);
    await onSaveMirrors(updated);
  };

  const handleAddMirror = async () => {
    if (!newMirrorName.trim() || !newMirrorUrl.trim()) return;
    const url = newMirrorUrl.includes('{query}')
      ? newMirrorUrl.trim()
      : `${newMirrorUrl.trim()}{query}`;
    const next: BookSourceMirror[] = [
      ...draftMirrors,
      {
        id: `mirror-${Date.now()}`,
        name: newMirrorName.trim(),
        description: '用户自定义书源镜像',
        urlTemplate: url,
        enabled: true,
      },
    ];
    await handleMirrorUpdate(next);
    setNewMirrorName('');
    setNewMirrorUrl('');
    onToast('已添加自定义书源镜像');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as FullBackupPayload;
      const stats = await importFullBackup(parsed);
      await onDataRestored();
      onToast(`恢复成功：已导入 ${stats.monographsCount} 部著作、${stats.notesCount} 条笔记`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'JSON 备份恢复失败');
    } finally {
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  const presetInfo = PROVIDER_PRESETS[draftAI.provider];

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 pb-8 pt-3">
      <header>
        <h1 className="font-serif text-xl font-bold text-ink dark:text-night-text">
          设置与 AI 研读引擎
        </h1>
        <p className="text-xs text-ink-subtle dark:text-night-muted">
          所有 API 密钥、书源域名与学术笔记均仅存储在您的设备本地 IndexedDB 中
        </p>
      </header>

      {/* 1. AI 学术研读引擎配置 */}
      <section className="rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface">
        <div className="mb-3 flex items-center gap-2">
          <Cpu className="h-4 w-4 text-cinnabar dark:text-[#D97A66]" />
          <h2 className="font-serif text-base font-bold text-ink dark:text-night-text">
            BYOK 大模型配置（三阶段生成引擎）
          </h2>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-night-muted">
              模型服务商
            </label>
            <select
              value={draftAI.provider}
              onChange={(e) => handleProviderChange(e.target.value as AIProvider)}
              className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-sm text-ink dark:border-night-border dark:bg-night dark:text-night-text"
            >
              {(Object.keys(PROVIDER_PRESETS) as AIProvider[]).map((p) => (
                <option key={p} value={p}>
                  {PROVIDER_PRESETS[p].label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-ink-subtle dark:text-night-muted">
              {presetInfo.hint}
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-night-muted">
              API Key（仅本地加密/存储，绝不上传第三方）
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={draftAI.apiKey}
                onChange={(e) => setDraftAI({ ...draftAI, apiKey: e.target.value })}
                placeholder={presetInfo.placeholderKey}
                className="w-full rounded-xl border border-paper-border bg-paper py-2 pl-3 pr-10 text-sm text-ink dark:border-night-border dark:bg-night dark:text-night-text"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-subtle"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-night-muted">
                Base URL
              </label>
              <input
                type="text"
                value={draftAI.baseUrl}
                onChange={(e) => setDraftAI({ ...draftAI, baseUrl: e.target.value })}
                className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-xs text-ink dark:border-night-border dark:bg-night dark:text-night-text"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-night-muted">
                模型名称（Model ID）
              </label>
              <input
                type="text"
                value={draftAI.model}
                onChange={(e) => setDraftAI({ ...draftAI, model: e.target.value })}
                className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-xs text-ink dark:border-night-border dark:bg-night dark:text-night-text"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-paper-border bg-paper p-3 text-xs dark:border-night-border dark:bg-night">
            <input
              type="checkbox"
              checked={draftAI.autoDailyDispatch !== false}
              onChange={(e) =>
                setDraftAI({ ...draftAI, autoDailyDispatch: e.target.checked })
              }
              className="mt-0.5 accent-cinnabar"
            />
            <div>
              <span className="font-semibold text-ink dark:text-night-text">
                开启「浩瀚学术史」每日自动随机推送
              </span>
              <p className="mt-0.5 leading-relaxed text-ink-subtle dark:text-night-muted">
                每天首次打开应用时，若今日尚未生成专属精读，自动从全人类学术史中随机遴选一部从未读过的经典并生成 7 大精读模块（仅消耗 1 次今日生成额度）。
              </p>
            </div>
          </label>

          {testMsg && (
            <div
              className={`rounded-xl p-3 text-xs ${
                testMsg.ok
                  ? 'bg-emerald-900/10 text-emerald-800 dark:bg-emerald-900/25 dark:text-emerald-300'
                  : 'bg-red-50 text-red-800 dark:bg-red-950/35 dark:text-red-300'
              }`}
            >
              {testMsg.ok && <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />}
              {testMsg.text}
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleTestAI}
              disabled={testing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-paper-border px-4 py-2 text-xs font-medium text-ink dark:border-night-border dark:text-night-text"
            >
              {testing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              测试连接
            </button>
            <button
              type="button"
              onClick={handleSaveAI}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cinnabar px-4 py-2 text-xs font-medium text-paper"
            >
              <Save className="h-3.5 w-3.5" />
              保存 AI 配置
            </button>
          </div>
        </div>
      </section>

      {/* 2. 外部书源镜像配置 */}
      <section className="rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface">
        <div className="mb-3 flex items-center gap-2">
          <Globe className="h-4 w-4 text-ultramarine dark:text-blue-300" />
          <h2 className="font-serif text-base font-bold text-ink dark:text-night-text">
            原著检索书源与镜像域名
          </h2>
        </div>
        <p className="mb-3 text-xs text-ink-subtle dark:text-night-muted">
          使用 <code className="rounded bg-paper-warm px-1 dark:bg-night-elevated">{'{query}'}</code> 作为书名/作者占位符，可随时更新 Z-Library 等镜像地址。
        </p>

        <div className="space-y-2.5">
          {draftMirrors.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-paper-border bg-paper p-3 dark:border-night-border dark:bg-night"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-ink dark:text-night-text">
                  <input
                    type="checkbox"
                    checked={m.enabled}
                    onChange={(e) =>
                      handleMirrorUpdate(
                        draftMirrors.map((x) =>
                          x.id === m.id ? { ...x, enabled: e.target.checked } : x
                        )
                      )
                    }
                    className="accent-cinnabar"
                  />
                  {m.name}
                </label>
                <button
                  type="button"
                  onClick={() =>
                    handleMirrorUpdate(draftMirrors.filter((x) => x.id !== m.id))
                  }
                  className="text-ink-subtle hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={m.urlTemplate}
                onChange={(e) =>
                  handleMirrorUpdate(
                    draftMirrors.map((x) =>
                      x.id === m.id ? { ...x, urlTemplate: e.target.value } : x
                    )
                  )
                }
                className="w-full rounded-lg border border-paper-border bg-paper-card px-2.5 py-1.5 font-mono text-[11px] text-ink-muted dark:border-night-border dark:bg-night-surface dark:text-night-muted"
              />
            </div>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            type="text"
            value={newMirrorName}
            onChange={(e) => setNewMirrorName(e.target.value)}
            placeholder="新增书源名称"
            className="rounded-xl border border-paper-border bg-paper px-3 py-2 text-xs dark:border-night-border dark:bg-night dark:text-night-text"
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={newMirrorUrl}
              onChange={(e) => setNewMirrorUrl(e.target.value)}
              placeholder="https://example.org/search?q={query}"
              className="flex-1 rounded-xl border border-paper-border bg-paper px-3 py-2 text-xs dark:border-night-border dark:bg-night dark:text-night-text"
            />
            <button
              type="button"
              onClick={handleAddMirror}
              className="inline-flex items-center rounded-xl bg-ink px-3 text-xs text-paper dark:bg-night-text dark:text-night"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 3. 外观与数据备份 */}
      <section className="rounded-2xl border border-paper-border bg-paper-card p-5 dark:border-night-border dark:bg-night-surface">
        <div className="flex items-center justify-between border-b border-paper-border pb-4 dark:border-night-border">
          <div>
            <h3 className="text-sm font-semibold text-ink dark:text-night-text">阅读外观主题</h3>
            <p className="text-xs text-ink-subtle dark:text-night-muted">
              当前：{isDark ? '夜间低对比深炭灰' : '日间暖纸白'}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 rounded-xl border border-paper-border px-3.5 py-2 text-xs font-medium text-ink dark:border-night-border dark:text-night-text"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            切换模式
          </button>
        </div>

        <div className="pt-4">
          <h3 className="text-sm font-semibold text-ink dark:text-night-text">
            全量数据备份与迁移（JSON）
          </h3>
          <p className="mt-0.5 text-xs text-ink-subtle dark:text-night-muted">
            包含全部著作精读档案、阅读笔记、划线记录与书源配置（不含大体积电子书原文件）。
          </p>
          <div className="mt-3 flex gap-2.5">
            <button
              type="button"
              onClick={async () => {
                const res = await exportFullDatabaseJson();
                onToast(res.message);
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-paper-border py-2.5 text-xs font-medium text-ink dark:border-night-border dark:text-night-text"
            >
              <Download className="h-4 w-4" />
              导出 JSON 备份
            </button>
            <button
              type="button"
              onClick={() => restoreInputRef.current?.click()}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-cinnabar/40 bg-cinnabar/10 py-2.5 text-xs font-medium text-cinnabar dark:text-[#E28A77]"
            >
              <Upload className="h-4 w-4" />
              从备份恢复
            </button>
            <input
              ref={restoreInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleRestoreFile}
              className="hidden"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
