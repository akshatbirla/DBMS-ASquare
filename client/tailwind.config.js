/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        midnight: '#0B0B0F',
        surface: '#15151D',
        raised: '#1D1D28',
        borderline: 'rgba(255, 255, 255, 0.08)',
        cream: '#F5F2EA',
        muted: '#9A97A3',
        amberfest: {
          DEFAULT: '#FFB020',
          hover: '#E69E00',
        },
        coral: '#FF5A5F',
        tealaccent: '#2DD4BF',
      },
      fontFamily: {
        display: ['Archivo', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        poster: '20px',
        sheet: '16px',
      },
      boxShadow: {
        deep: '0 20px 50px rgba(0, 0, 0, 0.55)',
      },
    },
  },
  plugins: [],
};
