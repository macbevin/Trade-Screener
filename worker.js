const ALLOWED_ORIGINS = new Set([
  'https://trade-screener.mttalpharadar.workers.dev',
  'http://100.69.50.69:5173',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'capacitor://localhost',
]);

function getAllowedOrigin(request) {
  const origin = request.headers.get('Origin') || '';
  if (ALLOWED_ORIGINS.has(origin) || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
    return origin;
  }
  return 'https://trade-screener.mttalpharadar.workers.dev';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const allowedOrigin = getAllowedOrigin(request);

    if (url.pathname === '/api/calendar') {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          headers: {
            'Access-Control-Allow-Origin': allowedOrigin,
            'Access-Control-Allow-Methods': 'GET, OPTIONS',
            'Access-Control-Allow-Headers': '*',
          },
        });
      }

      try {
        const [thisRes, nextRes] = await Promise.all([
          fetch('https://nfs.faireconomy.media/ff_calendar_thisweek.json', {
            headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
          }),
          fetch('https://nfs.faireconomy.media/ff_calendar_nextweek.json', {
            headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
          }).catch(() => null),
        ]);
        const thisJson = thisRes.ok ? await thisRes.json() : [];
        const nextJson = nextRes && nextRes.ok ? await nextRes.json() : [];
        const events = [
          ...(Array.isArray(thisJson) ? thisJson : []),
          ...(Array.isArray(nextJson) ? nextJson : []),
        ];
        return new Response(JSON.stringify({ events }), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': allowedOrigin,
            'Cache-Control': 'public, max-age=120',
          },
        });
      } catch (err) {
        return new Response(JSON.stringify({ events: [], error: String(err) }), {
          status: 502,
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': allowedOrigin },
        });
      }
    }

    if (url.pathname === '/api/news') {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          headers: {
            'Access-Control-Allow-Origin': allowedOrigin,
            'Access-Control-Allow-Methods': 'GET, OPTIONS',
            'Access-Control-Allow-Headers': '*',
          },
        });
      }

      const q = (url.searchParams.get('q') || 'stock market crypto').trim();
      const rawSym = (url.searchParams.get('symbol') || '').trim();
      const parseRssItems = (xml, defaultSource) => {
        const out = [];
        const decode = (s) =>
          (s || '')
            .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .trim();
        for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
          const block = m[1];
          const titleRaw = decode((block.match(/<title>([\s\S]*?)<\/title>/) || [])[1]);
          const link = decode((block.match(/<link>([\s\S]*?)<\/link>/) || [])[1]);
          const pubDate = decode((block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1]);
          const source =
            decode((block.match(/<News:Source[^>]*>([\s\S]*?)<\/News:Source>/i) || [])[1]) ||
            decode((block.match(/<source[^>]*>([\s\S]*?)<\/source>/i) || [])[1]) ||
            defaultSource;
          const cleanTitle = titleRaw.replace(/\s*-\s*[^-]+$/, '').trim() || titleRaw;
          if (cleanTitle && link) {
            out.push({
              id: link,
              title: cleanTitle,
              source,
              url: link,
              publishedAt: pubDate ? new Date(pubDate).getTime() : Date.now(),
            });
          }
          if (out.length >= 15) break;
        }
        return out;
      };

      try {
        let items = [];
        if (rawSym) {
          const yfRes = await fetch(
            `https://feeds.finance.yahoo.com/rss/2.0/headline?s=${encodeURIComponent(rawSym)}&region=US&lang=en-US`,
            { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/rss+xml, text/xml' } }
          ).catch(() => null);
          if (yfRes && yfRes.ok) {
            items = parseRssItems(await yfRes.text(), 'Yahoo Finance');
          }
        }
        if (items.length === 0) {
          const bingRes = await fetch(
            `https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss`,
            { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/rss+xml, text/xml' } }
          ).catch(() => null);
          if (bingRes && bingRes.ok) {
            items = parseRssItems(await bingRes.text(), 'Bing News');
          }
        }
        if (items.length === 0) {
          const ccRes = await fetch('https://min-api.cryptocompare.com/data/v2/news/?lang=EN', {
            headers: { Accept: 'application/json' },
          }).catch(() => null);
          if (ccRes && ccRes.ok) {
            const ccData = await ccRes.json();
            if (Array.isArray(ccData?.Data)) {
              items = ccData.Data.slice(0, 15).map((it) => ({
                id: String(it.id || it.url),
                title: String(it.title || ''),
                source: String(it.source_info?.name || it.source || 'Crypto News'),
                url: String(it.url || ''),
                publishedAt: (Number(it.published_on) || Math.floor(Date.now() / 1000)) * 1000,
              }));
            }
          }
        }
        return new Response(JSON.stringify({ items }), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': allowedOrigin,
            'Cache-Control': 'public, max-age=60',
          },
        });
      } catch (err) {
        return new Response(JSON.stringify({ items: [], error: String(err) }), {
          status: 502,
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': allowedOrigin },
        });
      }
    }

    if (url.pathname === '/api/yahoo') {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          headers: {
            'Access-Control-Allow-Origin': allowedOrigin,
            'Access-Control-Allow-Methods': 'GET, OPTIONS',
            'Access-Control-Allow-Headers': '*',
          },
        });
      }

      const symbol = url.searchParams.get('symbol') || '';
      const interval = url.searchParams.get('interval') || '1d';
      const range = url.searchParams.get('range') || '1y';
      if (!symbol) {
        return new Response(JSON.stringify({ error: 'Missing symbol' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': allowedOrigin },
        });
      }

      const target = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${encodeURIComponent(interval)}&range=${encodeURIComponent(range)}`;
      try {
        const res = await fetch(target, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            Accept: 'application/json',
          },
        });
        const body = await res.text();
        return new Response(body, {
          status: res.status,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': allowedOrigin,
            'Cache-Control': 'public, max-age=10',
          },
        });
      } catch (err) {
        return new Response(JSON.stringify({ error: String(err) }), {
          status: 502,
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': allowedOrigin },
        });
      }
    }

    const assetRes = await env.ASSETS.fetch(request);
    const headers = new Headers(assetRes.headers);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (url.searchParams.get('widget') !== '1') {
      headers.set('X-Frame-Options', 'SAMEORIGIN');
    }
    return new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    });
  },
};
