import React from 'react';
import { Discipline } from '../../types';

interface BookCoverArtProps {
  title: string;
  originalTitle?: string;
  author: string;
  publishYear: string;
  discipline: Discipline;
  accent?: 'cinnabar' | 'ultramarine' | 'olive' | 'ochre';
  size?: 'sm' | 'md' | 'lg';
}

const PALETTES: Record<
  NonNullable<BookCoverArtProps['accent']>,
  { bg: string; bg2: string; ink: string; line: string; badge: string }
> = {
  cinnabar: {
    bg: '#8C3B2B',
    bg2: '#5E2419',
    ink: '#FAF6EE',
    line: '#E6B8A2',
    badge: '#D97A66',
  },
  ultramarine: {
    bg: '#233D66',
    bg2: '#152540',
    ink: '#F4F7FB',
    line: '#9BB7E0',
    badge: '#5B86C5',
  },
  olive: {
    bg: '#2D4739',
    bg2: '#1B2E24',
    ink: '#F5F7F2',
    line: '#A6C2B2',
    badge: '#6E9A81',
  },
  ochre: {
    bg: '#7A5428',
    bg2: '#4D3316',
    ink: '#FBF7F0',
    line: '#E5C69B',
    badge: '#C99754',
  },
};

function renderDisciplineMotif(discipline: Discipline, stroke: string) {
  switch (discipline) {
    case '哲学':
    case '政治哲学':
      // 澄明同心圆与存在论轴线
      return (
        <g stroke={stroke} fill="none" strokeOpacity="0.38" strokeWidth="1.2">
          <circle cx="90" cy="115" r="46" />
          <circle cx="90" cy="115" r="30" strokeDasharray="3 3" />
          <circle cx="90" cy="115" r="14" />
          <line x1="28" y1="115" x2="152" y2="115" />
          <line x1="90" y1="56" x2="90" y2="174" />
        </g>
      );
    case '社会学':
    case '人类学':
      // 布尔迪厄式二维社会空间坐标与星点
      return (
        <g stroke={stroke} fill="none" strokeOpacity="0.4" strokeWidth="1.1">
          <line x1="30" y1="115" x2="150" y2="115" />
          <line x1="90" y1="62" x2="90" y2="168" />
          <rect x="44" y="76" width="92" height="78" strokeDasharray="2 3" />
          <circle cx="66" cy="92" r="4" fill={stroke} fillOpacity="0.55" />
          <circle cx="116" cy="96" r="6" fill={stroke} fillOpacity="0.35" />
          <circle cx="108" cy="136" r="4.5" fill={stroke} fillOpacity="0.45" />
          <circle cx="62" cy="138" r="3.5" fill={stroke} fillOpacity="0.5" />
          <line x1="66" y1="92" x2="116" y2="96" />
          <line x1="116" y1="96" x2="108" y2="136" />
        </g>
      );
    case '美学':
    case '艺术学':
      // 灵晕光环与黄金比例构图
      return (
        <g stroke={stroke} fill="none" strokeOpacity="0.42" strokeWidth="1.2">
          <rect x="36" y="72" width="108" height="86" />
          <line x1="102" y1="72" x2="102" y2="158" />
          <line x1="102" y1="124" x2="144" y2="124" />
          <path d="M 36 158 A 66 66 0 0 1 102 92 A 42 42 0 0 1 144 134" />
          <circle cx="118" cy="108" r="18" strokeDasharray="2 2" />
        </g>
      );
    case '历史学':
      // 布罗代尔三重时间地层波纹
      return (
        <g stroke={stroke} fill="none" strokeOpacity="0.42" strokeWidth="1.2">
          <path d="M 26 92 Q 58 76, 90 92 T 154 92" />
          <path d="M 26 115 Q 58 99, 90 115 T 154 115" />
          <path d="M 26 138 Q 58 122, 90 138 T 154 138" />
          <path d="M 26 158 Q 58 148, 90 158 T 154 158" strokeDasharray="3 3" />
        </g>
      );
    default:
      // 经典书册与思想星轨
      return (
        <g stroke={stroke} fill="none" strokeOpacity="0.4" strokeWidth="1.2">
          <polygon points="90,66 136,115 90,164 44,115" />
          <circle cx="90" cy="115" r="24" />
          <line x1="44" y1="115" x2="136" y2="115" strokeDasharray="2 2" />
        </g>
      );
  }
}

export const BookCoverArt: React.FC<BookCoverArtProps> = ({
  title,
  originalTitle,
  author,
  publishYear,
  discipline,
  accent = 'cinnabar',
  size = 'md',
}) => {
  const palette = PALETTES[accent] || PALETTES.cinnabar;

  const sizeClass =
    size === 'sm'
      ? 'h-24 w-[70px] rounded-lg'
      : size === 'lg'
        ? 'h-48 w-36 rounded-xl'
        : 'h-36 w-[104px] rounded-xl';

  return (
    <div
      className={`relative shrink-0 overflow-hidden shadow-md ring-1 ring-black/15 ${sizeClass}`}
      style={{
        background: `linear-gradient(155deg, ${palette.bg} 0%, ${palette.bg2} 100%)`,
      }}
    >
      {/* 左侧书脊装帧压痕 */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/35 via-white/15 to-transparent" />

      <svg
        viewBox="0 0 180 240"
        className="h-full w-full select-none"
        aria-label={`《${title}》封面`}
      >
        {/* 外框古典双线 */}
        <rect
          x="12"
          y="12"
          width="156"
          height="216"
          rx="4"
          fill="none"
          stroke={palette.line}
          strokeOpacity="0.4"
          strokeWidth="1"
        />
        <rect
          x="16"
          y="16"
          width="148"
          height="208"
          rx="2"
          fill="none"
          stroke={palette.line}
          strokeOpacity="0.2"
          strokeWidth="0.7"
        />

        {/* 顶部丛书刊名 */}
        <text
          x="90"
          y="34"
          textAnchor="middle"
          fill={palette.line}
          fontSize="9"
          letterSpacing="3"
          fontFamily='"Noto Serif SC", serif'
        >
          格致 · {discipline}
        </text>

        {/* 中部学科几何版画 */}
        {renderDisciplineMotif(discipline, palette.line)}

        {/* 书名 */}
        <text
          x="90"
          y={size === 'sm' ? '125' : '116'}
          textAnchor="middle"
          fill={palette.ink}
          fontSize={title.length > 8 ? '14' : '17'}
          fontWeight="700"
          fontFamily='"Noto Serif SC", Georgia, serif'
        >
          {title.length > 9 ? `${title.slice(0, 8)}…` : title}
        </text>

        {originalTitle && size !== 'sm' && (
          <text
            x="90"
            y="138"
            textAnchor="middle"
            fill={palette.line}
            fillOpacity="0.85"
            fontSize="8.5"
            fontStyle="italic"
            fontFamily='"Cormorant Garamond", Georgia, serif'
          >
            {originalTitle.length > 24 ? `${originalTitle.slice(0, 23)}…` : originalTitle}
          </text>
        )}

        {/* 底部作者与年份 */}
        <line
          x1="46"
          y1="184"
          x2="134"
          y2="184"
          stroke={palette.line}
          strokeOpacity="0.35"
          strokeWidth="0.8"
        />
        <text
          x="90"
          y="200"
          textAnchor="middle"
          fill={palette.ink}
          fillOpacity="0.92"
          fontSize="10.5"
          fontFamily='"Noto Serif SC", serif'
        >
          {author.length > 9 ? `${author.slice(0, 8)}…` : author}
        </text>
        <text
          x="90"
          y="214"
          textAnchor="middle"
          fill={palette.line}
          fillOpacity="0.75"
          fontSize="8.5"
          fontFamily='"Cormorant Garamond", serif'
        >
          {publishYear}
        </text>
      </svg>
    </div>
  );
};
