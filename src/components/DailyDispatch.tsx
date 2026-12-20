import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Brain,
  Calendar,
  Clock,
  Dices,
  Filter,
  Loader2,
  NotebookPen,
  Sparkles,
  Sun,
  Moon,
  Users,
} from 'lucide-react';
import { ALL_DISCIPLINES, CanonEntry, Discipline, Monograph, PipelineProgress } from '../types';
import {
  formatChineseDate,
  getRecommendedCanonForToday,
  getTodayDateStr,
  selectTodayMonograph,
} from '../services/dailyScheduler';
import { getAccentClasses } from '../utils/format';
import { BookCoverArt } from './visuals/BookCoverArt';
import { ScholarPortrait } from './visuals/ScholarPortrait';
import { DisciplineDistributionChart } from './visuals/AcademicDiagrams';

interface DailyDispatchProps {
  monographs: Monograph[];
  notesCountByBook: Record<string, number>;
  totalNotesCount: number;
  globalDueQuizCount: number;
  masteredQuizCount: number;
  isDark: boolean;
  autoDispatchProgress: PipelineProgress | null;
  onToggleTheme: () => void;
  onSelectMonograph: (monograph: Monograph) => void;
  onOpenGenerate: (preset?: Partial<CanonEntry>, initialMode?: 'specific' | 'random') => void;
  onOpenSymposium: () => void;
  onOpenGlobalReview: () => void;
}

export const DailyDispatch: React.FC<DailyDispatchProps> = ({
  monographs,
  notesCountByBook,
  totalNotesCount,
  globalDueQuizCount,
  masteredQuizCount,
  isDark,
  autoDispatchProgress,
  onToggleTheme,
  onSelectMonograph,
  onOpenGenerate,
  onOpenSymposium,
  onOpenGlobalReview,
}) => {
  const [selectedDiscipline, setSelectedDiscipline] = useState<Discipline | '全部'>('全部');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  const todayStr = getTodayDateStr();
  const todayHero = useMemo(() => selectTodayMonograph(monographs), [monographs]);
  const recommendedCanon = useMemo(() => getRecommendedCanonForToday(monographs), [monographs]);

  const filteredArchive = useMemo(() => {
    const sorted = [...monographs].sort((a, b) =>
      b.dispatchDate.localeCompare(a.dispatchDate) || b.createdAt - a.createdAt
    );
    if (selectedDiscipline === '全部') return sorted;
    return sorted.filter((m) => m.discipline === selectedDiscipline);
  }, [monographs, selectedDiscipline]);

  const calendarGroups = useMemo(() => {
    const map = new Map<string, Monograph[]>();
    filteredArchive.forEach((m) => {
      const month = m.dispatchDate.slice(0, 7);
      const list = map.get(month) || [];
      list.push(m);
      map.set(month, list);
    });
    return Array.from(map.entries());
  }, [filteredArchive]);

  const heroAccent = getAccentClasses(todayHero?.coverAccent);

  return (
    <div className="mx-auto max-w-2xl px-4 pb-6 pt-3">
      {/* 顶部刊头 */}
      <header className="mb-5 flex items-end justify-between border-b border-paper-border pb-3.5 dark:border-night-border">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-serif text-2xl font-bold tracking-[0.14em] text-ink dark:text-night-text">
              格致
            </span>
            <span className="font-display text-lg italic text-cinnabar dark:text-[#D97A66]">
              Logos
            </span>
          </div>
          <p className="mt-0.5 text-xs tracking-wider text-ink-subtle dark:text-night-muted">
            {formatChineseDate(todayStr)} · 每日跨学科经典精读
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-paper-border bg-paper-card text-ink-muted transition hover:text-ink dark:border-night-border dark:bg-night-surface dark:text-night-muted dark:hover:text-night-text"
            aria-label="切换日夜模式"
            title={isDark ? '切换日间纸质模式' : '切换夜间护眼模式'}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => onOpenGenerate(undefined, 'random')}
            className="flex items-center gap-1.5 rounded-full bg-cinnabar px-3.5 py-2 text-xs font-medium text-paper shadow-sm transition hover:bg-cinnabar-light active:scale-95"
          >
            <Dices className="h-3.5 w-3.5" />
            <span>随机漫游</span>
          </button>
        </div>
      </header>

      {/* 每日自动从学术史生成时的实时进度横幅 */}
      {autoDispatchProgress && (
        <section className="mb-5 rounded-xl border border-cinnabar/30 bg-cinnabar-soft/60 p-3.5 dark:border-[#D97A66]/35 dark:bg-cinnabar/15">
          <div className="flex items-center justify-between text-xs font-semibold text-cinnabar dark:text-[#E28A77]">
            <span className="flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              今日学术史自动策展 · {autoDispatchProgress.label}
            </span>
            <span>{autoDispatchProgress.percent}%</span>
          </div>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-paper-warm dark:bg-night-elevated">
            <div
              className="h-full rounded-full bg-cinnabar transition-all duration-500"
              style={{ width: `${autoDispatchProgress.percent}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted dark:text-night-muted">
            {autoDispatchProgress.detail}
          </p>
        </section>
      )}

      {/* 智识年轮微仪表盘 + 今日全局复习胶囊 */}
      <section className="mb-5 grid grid-cols-4 gap-2">
        <div className="rounded-xl border border-paper-border bg-paper-card p-2.5 text-center dark:border-night-border dark:bg-night-surface">
          <p className="font-display text-lg font-bold text-ink dark:text-night-text">
            {monographs.length}
          </p>
          <p className="text-[10px] text-ink-subtle dark:text-night-muted">精读著作</p>
        </div>
        <div className="rounded-xl border border-paper-border bg-paper-card p-2.5 text-center dark:border-night-border dark:bg-night-surface">
          <p className="font-display text-lg font-bold text-ultramarine dark:text-blue-300">
            {new Set(monographs.map((m) => m.discipline)).size}
          </p>
          <p className="text-[10px] text-ink-subtle dark:text-night-muted">涉猎学科</p>
        </div>
        <div className="rounded-xl border border-paper-border bg-paper-card p-2.5 text-center dark:border-night-border dark:bg-night-surface">
          <p className="font-display text-lg font-bold text-ink dark:text-night-text">
            {totalNotesCount}
          </p>
          <p className="text-[10px] text-ink-subtle dark:text-night-muted">笔记沉淀</p>
        </div>
        <button
          type="button"
          onClick={onOpenGlobalReview}
          className="rounded-xl border border-cinnabar/35 bg-cinnabar/10 p-2.5 text-center transition hover:bg-cinnabar/20 dark:border-[#D97A66]/40 dark:bg-cinnabar/20"
        >
          <p className="flex items-center justify-center gap-1 font-display text-lg font-bold text-cinnabar dark:text-[#E28A77]">
            <Brain className="h-3.5 w-3.5" />
            {globalDueQuizCount}
          </p>
          <p className="text-[10px] font-medium text-cinnabar dark:text-[#E28A77]">
            {globalDueQuizCount > 0 ? '待复习' : `已掌握${masteredQuizCount}`}
          </p>
        </button>
      </section>

      {/* 今日主推精读卡片 */}
      {todayHero && (
        <section className="mb-6">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cinnabar dark:text-[#D97A66]">
              TODAY&apos;S DISPATCH · 今日精读
            </span>
            <span className="text-[11px] text-ink-subtle dark:text-night-muted">
              {todayHero.dispatchDate}
            </span>
          </div>

          <article
            onClick={() => onSelectMonograph(todayHero)}
            className="group cursor-pointer overflow-hidden rounded-2xl border border-paper-border bg-paper-card shadow-sm transition hover:shadow-md dark:border-night-border dark:bg-night-surface"
          >
            <div className={`h-1.5 w-full ${heroAccent.bar}`} />
            <div className="p-5">
              {/* 顶部画报式双栏：典藏书封 + 书名/作者 */}
              <div className="flex gap-4">
                <BookCoverArt
                  title={todayHero.title}
                  originalTitle={todayHero.originalTitle}
                  author={todayHero.author}
                  publishYear={todayHero.publishYear}
                  discipline={todayHero.discipline}
                  accent={todayHero.coverAccent}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${heroAccent.badge}`}>
                      {todayHero.discipline}
                    </span>
                    <span className="text-xs text-ink-subtle dark:text-night-muted">
                      {todayHero.publishYear}
                    </span>
                    {todayHero.hasLocalBook && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-900/10 px-2 py-0.5 text-[10px] text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                        <BookMarked className="h-3 w-3" />
                        原著
                      </span>
                    )}
                  </div>

                  <h1 className="font-serif text-xl font-bold leading-snug text-ink group-hover:text-cinnabar dark:text-night-text dark:group-hover:text-[#D97A66]">
                    《{todayHero.title}》
                  </h1>
                  {todayHero.originalTitle && (
                    <p className="mt-1 line-clamp-1 font-display text-xs italic text-ink-subtle dark:text-night-muted">
                      {todayHero.originalTitle}
                    </p>
                  )}

                  <div className="mt-3 flex items-center gap-2">
                    <ScholarPortrait
                      author={todayHero.author}
                      authorOriginal={todayHero.authorOriginal}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink dark:text-night-text">
                        {todayHero.author}
                      </p>
                      {todayHero.authorOriginal && (
                        <p className="truncate font-display text-[11px] italic text-ink-subtle dark:text-night-muted">
                          {todayHero.authorOriginal}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 一句话核心命题 */}
              <div className="my-4 border-l-2 border-cinnabar/60 pl-3.5 dark:border-[#D97A66]/60">
                <p className="font-serif text-[14.5px] leading-relaxed text-ink/90 dark:text-night-text/90">
                  {todayHero.thesisStatement}
                </p>
              </div>

              {/* 底部进度与入口 */}
              <div className="mt-4 flex items-center justify-between border-t border-paper-border/80 pt-3.5 dark:border-night-border">
                <div className="flex items-center gap-3.5 text-xs text-ink-subtle dark:text-night-muted">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    约 {todayHero.estimatedMinutes} 分钟
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <NotebookPen className="h-3.5 w-3.5" />
                    {notesCountByBook[todayHero.id] || 0} 条笔记
                  </span>
                  <span>精读 {todayHero.readingProgress}%</span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-cinnabar dark:text-[#D97A66]">
                  进入解构
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>

              {/* 进度条 */}
              <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-paper-warm dark:bg-night-elevated">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${heroAccent.bar}`}
                  style={{ width: `${Math.max(4, todayHero.readingProgress)}%` }}
                />
              </div>
            </div>
          </article>
        </section>
      )}

      {/* 双核心 AI 引擎：学术史无限随机推送 + 跨时空思想史圆桌 */}
      <section className="mb-6 space-y-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="flex flex-col justify-between rounded-xl border border-cinnabar/30 bg-cinnabar-soft/45 p-4 dark:border-[#D97A66]/30 dark:bg-cinnabar/10">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-cinnabar dark:text-[#E28A77]">
                <Dices className="h-3.5 w-3.5" />
                <span>浩瀚学术史 · 无限随机</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                跨越三千年东西方思想史，随机邂逅一部从未读过的经典。
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenGenerate(undefined, 'random')}
              className="mt-3 w-full rounded-lg bg-cinnabar py-2 text-xs font-medium text-paper shadow-sm transition hover:bg-cinnabar-light active:scale-95"
            >
              随机邂逅经典
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-ultramarine/30 bg-ultramarine-soft/50 p-4 dark:border-blue-400/30 dark:bg-ultramarine/15">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ultramarine dark:text-blue-300">
                <Users className="h-3.5 w-3.5" />
                <span>思想史圆桌 · Symposium</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                邀请书库 2~4 位思想家就同一当代议题同台辩论交锋。
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSymposium}
              className="mt-3 w-full rounded-lg bg-ultramarine py-2 text-xs font-medium text-paper shadow-sm transition hover:bg-ultramarine-light active:scale-95"
            >
              开启大师圆桌
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-dashed border-paper-border bg-paper-warm/70 p-4 dark:border-night-border dark:bg-night-surface/60">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[11px] font-medium text-ultramarine dark:text-blue-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>典藏书单推荐 · {recommendedCanon.discipline}</span>
              </div>
              <h3 className="mt-1 font-serif text-base font-bold text-ink dark:text-night-text">
                《{recommendedCanon.title}》 · {recommendedCanon.author}（{recommendedCanon.publishYear}）
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                {recommendedCanon.tagline}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenGenerate(recommendedCanon, 'specific')}
              className="shrink-0 rounded-lg border border-ultramarine/30 bg-paper-card px-3 py-1.5 text-xs font-medium text-ultramarine transition hover:bg-ultramarine hover:text-paper dark:border-blue-400/30 dark:bg-night-elevated dark:text-blue-300"
            >
              精读此书
            </button>
          </div>
        </div>
      </section>

      {/* 学科分布可视化图表 */}
      <DisciplineDistributionChart monographs={monographs} />

      {/* 历史推送与学科筛选 */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-ink-subtle dark:text-night-muted" />
            <h2 className="font-serif text-base font-bold text-ink dark:text-night-text">
              精读归档
            </h2>
            <span className="text-xs text-ink-subtle dark:text-night-muted">
              ({filteredArchive.length})
            </span>
          </div>

          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'list' ? 'calendar' : 'list')}
            className="inline-flex items-center gap-1 rounded-lg border border-paper-border bg-paper-card px-2.5 py-1 text-xs text-ink-muted dark:border-night-border dark:bg-night-surface dark:text-night-muted"
          >
            <Calendar className="h-3.5 w-3.5" />
            {viewMode === 'list' ? '按月日历' : '列表视图'}
          </button>
        </div>

        {/* 学科筛选条 */}
        <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto pb-1">
          {(['全部', ...ALL_DISCIPLINES] as const).map((disc) => {
            const active = selectedDiscipline === disc;
            return (
              <button
                key={disc}
                type="button"
                onClick={() => setSelectedDiscipline(disc)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs transition ${
                  active
                    ? 'bg-ink text-paper dark:bg-night-text dark:text-night font-medium'
                    : 'border border-paper-border bg-paper-card text-ink-muted hover:border-ink-subtle dark:border-night-border dark:bg-night-surface dark:text-night-muted'
                }`}
              >
                {disc}
              </button>
            );
          })}
        </div>

        {/* 归档列表或月度日历分组 */}
        {filteredArchive.length === 0 ? (
          <div className="rounded-xl border border-paper-border bg-paper-card p-8 text-center dark:border-night-border dark:bg-night-surface">
            <p className="font-serif text-sm text-ink-muted dark:text-night-muted">
              当前学科下尚无已生成的精读著作。
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenGenerate(
                  selectedDiscipline === '全部' ? undefined : { discipline: selectedDiscipline }
                )
              }
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-cinnabar px-4 py-2 text-xs font-medium text-paper"
            >
              <Sparkles className="h-3.5 w-3.5" />
              立即为「{selectedDiscipline}」生成一部经典
            </button>
          </div>
        ) : viewMode === 'list' ? (
          <div className="space-y-3">
            {filteredArchive.map((item) => {
              const acc = getAccentClasses(item.coverAccent);
              return (
                <article
                  key={item.id}
                  onClick={() => onSelectMonograph(item)}
                  className="flex cursor-pointer gap-3.5 rounded-xl border border-paper-border bg-paper-card p-3.5 transition hover:border-cinnabar/40 dark:border-night-border dark:bg-night-surface"
                >
                  <BookCoverArt
                    title={item.title}
                    author={item.author}
                    publishYear={item.publishYear}
                    discipline={item.discipline}
                    accent={item.coverAccent}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${acc.badge}`}>
                          {item.discipline}
                        </span>
                        <span className="text-[11px] text-ink-subtle dark:text-night-muted">
                          {item.dispatchDate}
                        </span>
                      </div>
                      <span className="text-[11px] text-ink-subtle dark:text-night-muted">
                        {item.readingProgress}%
                      </span>
                    </div>
                    <h3 className="mt-1.5 truncate font-serif text-base font-bold text-ink dark:text-night-text">
                      《{item.title}》
                    </h3>
                    <p className="text-xs text-ink-muted dark:text-night-muted">
                      {item.author} · {item.publishYear}
                    </p>
                    <p className="mt-1.5 line-clamp-2 font-serif text-xs leading-relaxed text-ink/80 dark:text-night-text/80">
                      {item.thesisStatement}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            {calendarGroups.map(([month, items]) => (
              <div key={month} className="rounded-xl border border-paper-border bg-paper-card p-4 dark:border-night-border dark:bg-night-surface">
                <h3 className="mb-3 border-b border-paper-border pb-2 font-serif text-sm font-bold text-cinnabar dark:border-night-border dark:text-[#D97A66]">
                  {month.replace('-', ' 年 ')} 月
                </h3>
                <div className="space-y-2.5">
                  {items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectMonograph(item)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-paper-warm dark:hover:bg-night-elevated"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-paper-warm font-serif text-xs font-bold text-ink dark:bg-night-elevated dark:text-night-text">
                          {item.dispatchDate.slice(8, 10)}日
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-serif text-sm font-semibold text-ink dark:text-night-text">
                            《{item.title}》
                          </p>
                          <p className="truncate text-[11px] text-ink-subtle dark:text-night-muted">
                            {item.author} · {item.discipline}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-ink-subtle" />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
