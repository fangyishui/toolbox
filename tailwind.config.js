/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // 自定义一些现代化、VSCode / JetBrains 风格的主题色
        dark: {
          bg: "#1e1e1e",
          sidebar: "#252526",
          active: "#37373d",
          border: "#3c3c3c",
          text: "#cccccc"
        },
        light: {
          bg: "#ffffff",
          sidebar: "#f3f3f3",
          active: "#e4e4e7",
          border: "#e5e7eb",
          text: "#1f2937"
        },
        // 皮肤（主题色）：映射到 CSS 变量，由运行时切换
        accent: {
          DEFAULT: "var(--accent-primary)",
          hover: "var(--accent-hover)",
          light: "var(--accent-light)",
          text: "var(--accent-text)"
        }
      }
    },
  },
  plugins: [],
}
