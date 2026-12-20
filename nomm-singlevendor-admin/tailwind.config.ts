import type { Config } from 'tailwindcss';

const config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  // content: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
  prefix: '',
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },

    extend: {
      transitionProperty: {
        // Customize or disable transition properties
        none: 'none',
      },
      colors: {
        'nomm-brand-primary': 'var(--nomm-brand-primary)',
        'nomm-brand-primary-dark': 'var(--nomm-brand-primary-dark)',
        'nomm-brand-primary-light': 'var(--nomm-brand-primary-light)',
        'nomm-background': 'var(--nomm-background)',
        'nomm-surface': 'var(--nomm-surface)',
        'nomm-text-primary': 'var(--nomm-text-primary)',
        'nomm-text-secondary': 'var(--nomm-text-secondary)',
        'nomm-border': 'var(--nomm-border)',
        'nomm-success': 'var(--nomm-success)',
        'nomm-warning': 'var(--nomm-warning)',
        'nomm-error': 'var(--nomm-error)',
        'primary-color': 'var(--primary-color)',
        'primary-dark': 'var(--primary-dark)',
        'secondary-color': 'var(--secondary-color)',
        'secondary-border-color': '#111827',
        'dark-950': 'var(--dark-950)',
        'dark-900': 'var(--dark-900)',
        'dark-600': 'var(--dark-600)',
      },
      width: {
        'custom-button': '110px',
        'app-bar-search-width': '408px',
      },
      height: {
        'custom-button': '45px',
      },
      fontSize: {
        'heading-1': '20px',
        'heading-2': '36px',
        'card-h1': '16px',
        'card-h2': '',
        'btn-h': '',
      },
    },
  },
  plugins: [],
} satisfies Config;

export default config;
