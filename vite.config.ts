import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import fs from 'node:fs'
import path from 'node:path'

function localPersistencePlugin(): Plugin {
  const filePath = path.resolve(process.cwd(), 'saved_chart_state.json')
  const publicPath = path.resolve(process.cwd(), 'public', 'saved_chart_state.json')

  const handleMiddleware = (req: any, res: any, next: any) => {
    const url = req.url ? req.url.split('?')[0] : ''

    if (url === '/api/save-state' && req.method === 'POST') {
      let body = ''
      req.on('data', (chunk: any) => {
        body += chunk
      })
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body)
          const formatted = JSON.stringify(parsed, null, 2)
          fs.writeFileSync(filePath, formatted, 'utf-8')
          try {
            fs.writeFileSync(publicPath, formatted, 'utf-8')
          } catch {}
          res.setHeader('Content-Type', 'application/json')
          res.statusCode = 200
          res.end(
            JSON.stringify({
              success: true,
              file: 'saved_chart_state.json',
              path: filePath,
              timestamp: new Date().toISOString(),
            })
          )
        } catch (err: any) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ success: false, error: err?.message }))
        }
      })
      return
    }

    if (url === '/api/load-state' && req.method === 'GET') {
      try {
        if (fs.existsSync(filePath)) {
          const content = fs.readFileSync(filePath, 'utf-8')
          res.setHeader('Content-Type', 'application/json')
          res.statusCode = 200
          res.end(content)
          return
        } else {
          res.setHeader('Content-Type', 'application/json')
          res.statusCode = 404
          res.end(JSON.stringify({ success: false, message: 'No saved state file found' }))
          return
        }
      } catch (err: any) {
        res.statusCode = 500
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ success: false, error: err?.message }))
        return
      }
    }

    next()
  }

  return {
    name: 'local-persistence-plugin',
    configureServer(server) {
      server.middlewares.use(handleMiddleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleMiddleware)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), localPersistencePlugin()],
})
