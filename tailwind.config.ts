import type { Config } from 'tailwindcss'
const config: Config = {
  content: ['./app/**/*.{ts,tsx}','./components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0d0518',
        deep: '#1a0b2e',
        panel: '#221040',
        violet2: '#7c3aed',
        lilac: '#c084fc',
        mist: '#f1eaff',
      },
      boxShadow: {
        orb: '0 0 40px rgba(168,85,247,.55), 0 0 90px rgba(124,58,237,.35)',
        card: '0 10px 30px rgba(0,0,0,.35)',
      },
      borderRadius: { 'bub': '28px' }
    }
  },
  plugins: []
}
export default config
