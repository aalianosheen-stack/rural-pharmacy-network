/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#0F5132', 50: '#E8F3EC', 100: '#CFE6D8', 600: '#14663F', 700: '#0F5132', 800: '#0A3B24', 900: '#06261A' },
        amber: { DEFAULT: '#F2A93B', 100: '#FDEFD6', 600: '#D98E1F' },
        cream: '#FFF6E5',
        charcoal: '#1F2A2E',
        night: { DEFAULT: '#0E1714', 2: '#15211C', 3: '#1D2C26' },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
        urdu: ['"Noto Nastaliq Urdu"', '"Jameel Noori Nastaleeq"', 'serif'],
      },
      boxShadow: { card: '0 1px 2px rgba(15,81,50,.06), 0 4px 16px rgba(15,81,50,.06)' },
    },
  },
  plugins: [],
};
