/** @type {import('tailwindcss').Config} */
// Design tokens shared with the public site: off-black + white + greys,
// 4/6/8px radii, no card shadows.
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1D1D1B',
        // Tailwind's gray scale remapped to the brand greys
        gray: {
          50: '#FAFAFA',
          100: '#F4F4F4',
          200: '#EBEBEB',
          300: '#CCCCCC',
          400: '#949494',
          500: '#767676',
          600: '#676767',
          700: '#545454',
          800: '#3F3F3F',
          900: '#1D1D1B',
        },
        // legacy names kept so nothing breaks; now monochrome
        green: { DEFAULT: '#1D1D1B', dark: '#3F3F3F', light: '#F4F4F4' },
        cream: '#F4F4F4',
        brand: { gray: '#767676' },
        forest: '#283833',
        sand: '#A79C7A',
      },
      fontFamily: {
        sans: ['"Inter Tight"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        serif: ['"Libre Baskerville"', 'Baskerville', 'Georgia', 'serif'],
      },
      borderRadius: {
        DEFAULT: '4px',
        md: '4px',
        lg: '4px',
        xl: '6px',
        '2xl': '8px',
      },
      boxShadow: {
        sm: 'none',
      },
      transitionTimingFunction: {
        bo: 'cubic-bezier(.25,.1,.5,1)',
      },
    },
  },
  plugins: [],
}
