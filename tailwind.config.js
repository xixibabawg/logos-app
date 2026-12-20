/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        paper: {
          DEFAULT: '#F9F7F2',
          warm: '#F2EEE5',
          card: '#FDFCF9',
          border: '#E5DFD3',
        },
        ink: {
          DEFAULT: '#1C1B19',
          muted: '#5A554C',
          subtle: '#8A8377',
        },
        night: {
          DEFAULT: '#161615',
          surface: '#1F1E1C',
          elevated: '#282724',
          border: '#33312D',
          text: '#E6E2D8',
          muted: '#A39E93',
        },
        cinnabar: {
          DEFAULT: '#8C3B2B',
          light: '#A84B38',
          soft: '#F4E8E5',
        },
        ultramarine: {
          DEFAULT: '#2B4C7E',
          light: '#3A629E',
          soft: '#E8EEF6',
        },
      },
      fontFamily: {
        serif: [
          '"Noto Serif SC"',
          '"Source Han Serif SC"',
          '"Songti SC"',
          '"Cormorant Garamond"',
          'Georgia',
          'serif',
        ],
        sans: [
          '"Noto Sans SC"',
          '"PingFang SC"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'sans-serif',
        ],
        display: [
          '"Cormorant Garamond"',
          '"Noto Serif SC"',
          'Georgia',
          'serif',
        ],
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};
