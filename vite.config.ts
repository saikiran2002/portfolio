import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// base './' makes the build work on GitHub Pages regardless of repo name
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    // each award page and the physics lab are separate HTML entries
    rollupOptions: {
      input: {
        main: page('./index.html'),
        vis2026: page('./awards/vis2026/index.html'),
        lab: page('./lab/index.html'),
      },
    },
  },
})
