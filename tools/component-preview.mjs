import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { once } from 'node:events'
import { pathToFileURL } from 'node:url'

const gallery = new URL('../components/', import.meta.url)
const kit = new URL('../skills/build-production-website/assets/components/', import.meta.url)
const source = (folder, path) => readFile(new URL(path, folder), 'utf8')
const samples = ['pricing', 'form', 'table', 'navigation', 'dialog', 'layout']
export async function files() {
  const output = new Map()
  const panels = []
  for (const name of samples) {
    const html = await source(kit, name + '.html')
    panels.push('<section hidden data-example="' + name + '" aria-labelledby="title-' + name + '">' +
      '<h2 class="sr" id="title-' + name + '">' + name + ' example</h2>\n' + html + '</section>')
    output.set(name + '.html', html)
  }
  const shell = await source(gallery, 'index.html')
  output.set('index.html', shell.replace('<!-- examples -->', () => panels.join('\n')))
  for (const file of ['gallery.css', 'gallery.js']) output.set(file, await source(gallery, file))
  for (const file of ['components.js', 'components.css', 'components.d.ts']) output.set(file, await source(kit, file))
  return output
}

export async function start(port = 0) {
  const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', ts: 'text/plain' }
  const pages = await files()
  const server = createServer((req, res) => {
    const path = req.url.split('?')[0]
    if (path === '/') return res.writeHead(302, { location: '/components/' }).end()
    const name = path.slice('/components/'.length) || 'index.html'
    if (!path.startsWith('/components/') || !pages.has(name)) return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': types[name.split('.').at(-1)] + '; charset=utf-8' }).end(pages.get(name))
  })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  return { origin: 'http://127.0.0.1:' + server.address().port, close() {
    server.close()
    server.closeAllConnections()
  } }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.includes('--build')) {
    const dir = new URL('../artifacts/components/', import.meta.url)
    await mkdir(dir, { recursive: true })
    for (const [path, data] of await files()) await writeFile(new URL(path, dir), data)
  } else {
    const site = await start(Number(process.env.PORT ?? 4173))
    console.log('Component kit  ' + site.origin + '/components/')
  }
}
