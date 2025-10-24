import { defineConfig } from 'vite'

// https://vitejs.dev/config/
export default defineConfig({
  base: '/Dimitri-WEI-Lingfeng/monaco-inline-diff-editor-with-accept-reject-undo', // GitHub Pages 仓库名
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks: {
          'monaco-editor': ['monaco-editor'],
          'diff': ['diff']
        }
      }
    }
  },
  server: {
    port: 3000,
    host: true
  }
})
