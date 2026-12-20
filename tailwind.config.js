/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        canvas: {
          light: '#F6F7F9',
          dark: '#0E1015',
        },
        surface: {
          light: '#FFFFFF',
          dark: '#161922',
        },
        accent: {
          DEFAULT: '#1D4ED8',
          hover: '#1E40AF',
          dark: '#3B82F6',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -16px rgba(15, 23, 42, 0.14)',
        modal: '0 24px 64px -16px rgba(15, 23, 42, 0.35)',
      },
    },
  },
  plugins: [],
};
