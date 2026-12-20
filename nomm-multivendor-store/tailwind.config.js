/* eslint-disable no-undef */
/* eslint-disable @typescript-eslint/no-require-imports */
/** @type {import('tailwindcss').Config} */

module.exports = {
  // NOTE: Update this to include the paths to all of your component files.
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./lib/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        "nomm-primary": "#FF6B00",
        "nomm-primary-dark": "#D84315",
        "nomm-primary-light": "#FFF3E0",
        "nomm-secondary": "#FFA921",
        "nomm-background": "#FFF8F1",
        "nomm-surface": "#FFFFFF",
        "nomm-border": "#F0E0D2",
        "nomm-success": "#16A34A",
        "nomm-warning": "#F59E0B",
        "nomm-error": "#DC2626",
      },
    },
  },
  plugins: [],
};
