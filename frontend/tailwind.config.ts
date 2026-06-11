import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#edf7f5',
          100: '#d5eee8',
          200: '#adddce',
          300: '#7bc7b2',
          400: '#4baf94',
          500: '#2f937b',
          600: '#247764',
          700: '#1f5f51',
          800: '#1d4c42',
          900: '#1a4038',
        },
        accent: {
          50: '#fff6ea',
          100: '#fee9c9',
          200: '#fdd08d',
          300: '#f9b55d',
          400: '#f59a32',
          500: '#e97a14',
          600: '#ca5e0c',
          700: '#a5470d',
          800: '#863913',
          900: '#6d3113',
        },
      },
      boxShadow: {
        card: '0 10px 30px rgba(15, 23, 42, 0.08)',
        soft: '0 4px 12px rgba(15, 23, 42, 0.08)',
      },
    },
  },
  plugins: [],
};
export default config;
