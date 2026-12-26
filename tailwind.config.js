/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        headline: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        brand: {
          50: '#fff1f2',
          100: '#fedad6',
          200: '#ffb4ac',
          300: '#ff8a80',
          400: '#e05252',
          500: '#991b1b',
          600: '#760009',
          700: '#690007',
          800: '#520005',
          900: '#3d0004',
          950: '#290002',
        },
        academic: {
          crimson: '#760009',
          crimsonHover: '#991b1b',
          azure: '#006399',
          azureLight: '#94ccff',
          canvas: '#f8f9ff',
          surfaceLow: '#eff4ff',
          surface: '#e5eeff',
          surfaceHigh: '#dce9ff',
          outline: '#e1bfbb',
          navy: '#031427',
          navyLow: '#0b1c30',
          navyCard: '#102034',
          navyHigh: '#1b2b3f',
          navyBorder: '#26364a',
          navyText: '#d3e4fe',
        },
      },
    },
  },
  plugins: [],
};
