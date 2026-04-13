/** @type {import('tailwindcss').Config} */
const tailwindConfig = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './lib/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: '#121211',
        paper: '#e8e5df',
        acid: '#c9d7c0',
        signal: '#e3a59d',
        pool: '#d7c8dd',
        carbon: '#232322',
        mist: '#a8aaa7',
        void: '#0e0e0d'
      },
      boxShadow: {
        hard: '6px 6px 0 #111111'
      }
    }
  },
  plugins: []
};

export default tailwindConfig;
