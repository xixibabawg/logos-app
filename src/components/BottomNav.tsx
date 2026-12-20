import React from 'react';
import { BookOpen, Compass, NotebookPen, Settings2 } from 'lucide-react';
import { TabKey } from '../types';

interface BottomNavProps {
  activeTab: TabKey;
  onChange: (tab: TabKey) => void;
  notesCount: number;
}

const NAV_ITEMS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'daily', label: '今日精读', icon: Compass },
  { key: 'library', label: '书库', icon: BookOpen },
  { key: 'notes', label: '笔记', icon: NotebookPen },
  { key: 'settings', label: '设置', icon: Settings2 },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChange, notesCount }) => {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-paper-border bg-paper/95 backdrop-blur-md dark:border-night-border dark:bg-night/95 pb-safe"
      aria-label="主导航"
    >
      <div className="mx-auto flex max-w-2xl items-center justify-around px-2 py-1.5">
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChange(key)}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 transition-colors ${
                active
                  ? 'text-cinnabar dark:text-[#D97A66]'
                  : 'text-ink-subtle hover:text-ink dark:text-night-muted dark:hover:text-night-text'
              }`}
            >
              <div className="relative">
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.2]' : 'stroke-[1.7]'}`} />
                {key === 'notes' && notesCount > 0 && (
                  <span className="absolute -right-2.5 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-cinnabar px-1 text-[10px] font-medium text-paper dark:bg-[#C76956]">
                    {notesCount > 99 ? '99+' : notesCount}
                  </span>
                )}
              </div>
              <span className={`text-[11px] tracking-wide ${active ? 'font-semibold' : 'font-normal'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
