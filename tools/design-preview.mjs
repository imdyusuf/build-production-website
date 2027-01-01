import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import { pathToFileURL } from 'node:url'

export async function start(port = 0) {
  const types = { html: 'text/html', css: 'text/css', mjs: 'text/javascript' }
  const server = createServer(async (req, res) => {
    const request = req.url.split('?')[0]
    if (request === '/') return res.writeHead(302, { location: '/design/' }).end()
    const path = request === '/design/' ? '/design/index.html' : request
    if (!/^\/design\/(index\.html|(?:lab|samples)\.css|(?:lab|art|examples)\.mjs)$/.test(path) &&
        path !== '/skills/build-production-website/scripts/design-system.mjs')
      return res.writeHead(404).end()
    try {
      const bytes = await readFile(new URL('..' + path, import.meta.url))
      res.writeHead(200, { 'Content-Type': types[path.split('.').at(-1)] + '; charset=utf-8' }).end(bytes)
    } catch { res.writeHead(500).end() }
  })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  return { origin: 'http://127.0.0.1:' + server.address().port, close() {
    server.close()
    server.closeAllConnections()
  } }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const site = await start(Number(process.env.PORT ?? 4173))
  console.log('Design lab  ' + site.origin + '/design/')
}
