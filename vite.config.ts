import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

// public/demos 下的独立体验页：让 /demos/<页面>/ 这种目录访问命中目录内的 index.html。
// 只挂在 dev 与 preview 服务器上，不参与应用构建，也不进入主应用路由。
function demosDirectoryIndex(): Plugin {
  const rewrite = (req: { url?: string }, _res: unknown, next: () => void) => {
    const url = (req.url ?? '').split('?')[0]
    if (/^\/demos\/[^./]+\/$/.test(url)) req.url = `${url}index.html`
    next()
  }
  return {
    name: 'demos-directory-index',
    configureServer(server) {
      server.middlewares.use(rewrite)
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite)
    },
  }
}

// 演示用构建配置：不做代码分割优化，保持产物简单可读。
// base 使用相对路径，保证通过预览代理/任意子路径访问时资源不会 404（路由为 hash 模式，不依赖服务端重写）。
export default defineConfig({
  base: './',
  plugins: [vue(), demosDirectoryIndex()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
})
