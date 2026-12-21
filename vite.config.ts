import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import fs from 'node:fs'
import path from 'node:path'

function localPersistencePlugin(): Plugin {
  const filePath = path.resolve(process.cwd(), 'saved_chart_state.json')
  const publicPath = path.resolve(process.cwd(), 'public', 'saved_chart_state.json')

  const handleMiddleware = (req: any, res: any, next: any) => {
    const url = req.url ? req.url.split('?')[0] : ''

    if (url === '/api/calendar' && req.method === 'GET') {
      Promise.all([
        fetch('https://nfs.faireconomy.media/ff_calendar_thisweek.json', {
          headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
        }).then((r) => (r.ok ? r.json() : [])),
        fetch('https://nfs.faireconomy.media/ff_calendar_nextweek.json', {
          headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
        })
          .then((r) => (r.ok ? r.json() : []))
          .catch(() => []),
      ])
        .then(([thisJson, nextJson]) => {
          const events = [
            ...(Array.isArray(thisJson) ? thisJson : []),
            ...(Array.isArray(nextJson) ? nextJson : []),
          ]
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Access-Control-Allow-Origin', '*')
          res.end(JSON.stringify({ events }))
        })
        .catch((err: any) => {
          res.statusCode = 502
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ events: [], error: err?.message || 'Calendar proxy error' }))
        })
      return
    }

    if (url === '/api/news' && req.method === 'GET') {
      const reqUrl = new URL(req.url || '', 'http://localhost')
      const q = (reqUrl.searchParams.get('q') || 'stock market crypto').trim()
      const rawSym = (reqUrl.searchParams.get('symbol') || '').trim()
      const parseRssItems = (xml: string, defaultSource: string) => {
        const out: any[] = []
        const decode = (s?: string) =>
          (s || '')
            .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .trim()
        for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
          const block = m[1]
          const titleRaw = decode((block.match(/<title>([\s\S]*?)<\/title>/) || [])[1])
          const link = decode((block.match(/<link>([\s\S]*?)<\/link>/) || [])[1])
          const pubDate = decode((block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1])
          const source =
            decode((block.match(/<News:Source[^>]*>([\s\S]*?)<\/News:Source>/i) || [])[1]) ||
            decode((block.match(/<source[^>]*>([\s\S]*?)<\/source>/i) || [])[1]) ||
            defaultSource
          const cleanTitle = titleRaw.replace(/\s*-\s*[^-]+$/, '').trim() || titleRaw
          if (cleanTitle && link) {
            out.push({
              id: link,
              title: cleanTitle,
              source,
              url: link,
              publishedAt: pubDate ? new Date(pubDate).getTime() : Date.now(),
            })
          }
          if (out.length >= 15) break
        }
        return out
      }
      ;(async () => {
        try {
          let items: any[] = []
          if (rawSym) {
            const yfRes = await fetch(
              `https://feeds.finance.yahoo.com/rss/2.0/headline?s=${encodeURIComponent(rawSym)}&region=US&lang=en-US`,
              { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/rss+xml, text/xml' } }
            ).catch(() => null)
            if (yfRes && yfRes.ok) {
              items = parseRssItems(await yfRes.text(), 'Yahoo Finance')
            }
          }
          if (items.length === 0) {
            const bingRes = await fetch(
              `https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss`,
              { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/rss+xml, text/xml' } }
            ).catch(() => null)
            if (bingRes && bingRes.ok) {
              items = parseRssItems(await bingRes.text(), 'Bing News')
            }
          }
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Access-Control-Allow-Origin', '*')
          res.end(JSON.stringify({ items }))
        } catch (err: any) {
          res.statusCode = 502
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ items: [], error: err?.message || 'News proxy error' }))
        }
      })()
      return
    }

    if (url === '/api/yahoo' && req.method === 'GET') {
      const reqUrl = new URL(req.url || '', 'http://localhost')
      const sym = reqUrl.searchParams.get('symbol') || ''
      const interval = reqUrl.searchParams.get('interval') || '1d'
      const range = reqUrl.searchParams.get('range') || '1y'
      if (!sym) {
        res.statusCode = 400
        res.end(JSON.stringify({ error: 'Missing symbol' }))
        return
      }
      const target = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=${encodeURIComponent(interval)}&range=${encodeURIComponent(range)}`
      fetch(target, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Accept: 'application/json',
        },
      })
        .then(async (yfRes) => {
          const text = await yfRes.text()
          res.statusCode = yfRes.status
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Access-Control-Allow-Origin', '*')
          res.end(text)
        })
        .catch((err: any) => {
          res.statusCode = 502
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: err?.message || 'Proxy error' }))
        })
      return
    }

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
  plugins: [react(), localPersistencePlugin()],
  build: {
    sourcemap: false,
  },
})
