import type { Config } from "tailwindcss";

const config: Config = {
    darkMode: ["class"],
    content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
  	extend: {
  		fontFamily: {
  			sans: ['var(--font-sans)', 'var(--font-geist-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
  			mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
  			display: ['var(--font-display)', 'Georgia', 'serif']
  		},
  		colors: {
  			background: 'var(--background)',
  			foreground: 'var(--foreground)',
  			// Matchella neutrals: warm, espresso-tinted (ink-900 = Espresso, used for text & buttons)
  			ink: {
  				DEFAULT: '#3E2723',
  				50: '#FAF7F5',
  				100: '#F1EBE7',
  				200: '#E1D6CF',
  				300: '#C9BAB0',
  				400: '#9E8D83',
  				500: '#77665D',
  				600: '#5A4A42',
  				700: '#4A3A33',
  				800: '#43302A',
  				900: '#3E2723'
  			},
  			// Brand colour 1: Espresso #3E2723
  			espresso: {
  				DEFAULT: '#3E2723',
  				50: '#F8F3F1',
  				100: '#EFE4DF',
  				200: '#DEC8BE',
  				300: '#C6A595',
  				400: '#A57E6C',
  				500: '#84604F',
  				600: '#6A4A3D',
  				700: '#573B31',
  				800: '#4A3029',
  				900: '#3E2723',
  				950: '#2A1A17'
  			},
  			// Brand colour 2: Butter yellow #FFEDA2
  			butter: {
  				DEFAULT: '#FFEDA2',
  				50: '#FFFCEF',
  				100: '#FFF8D9',
  				200: '#FFF2BD',
  				300: '#FFEDA2',
  				400: '#FFE278',
  				500: '#F5CF4A',
  				600: '#D9AE2A',
  				700: '#A9821C'
  			},
  			cream: '#FFFBF0',
  			// Page background: light butter "paper" (grid lines added in globals.css)
  			paper: '#FBF3DD',
  			// Page background, warm oat-milk beige
  			oat: {
  				DEFAULT: '#EDE6DB',
  				50: '#F7F3ED',
  				100: '#F2ECE3',
  				200: '#E3D9CB',
  				300: '#D5C8B5'
  			}
  		},
  		// Hard offset shadows (no blur), borrowed from the Client Lab style
  		boxShadow: {
  			'hard-sm': '3px 3px 0 #3E2723',
  			hard: '4px 4px 0 #3E2723',
  			'hard-lg': '6px 6px 0 #3E2723',
  			'hard-butter': '5px 5px 0 #FFEDA2'
  		},
  		letterSpacing: {
  			widest: '0.25em'
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
