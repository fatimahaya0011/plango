/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Mulish"', 'Muli', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Poppins"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        canvas: '#FAFAFA',
        surface: '#FFFFFF',
        ink: {
          DEFAULT: '#0F172A',
          muted: '#475569',
          subtle: '#64748B',
        },
        pine: {
          DEFAULT: '#065F46',
          hover: '#047857',
          soft: '#ECFDF5',
        },
        saffron: {
          DEFAULT: '#B45309',
          light: '#D97706',
          soft: '#FFFBEB',
        },
      },
    },
  },
  plugins: [],
};
