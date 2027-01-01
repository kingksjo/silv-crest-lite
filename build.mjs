import { build } from 'esbuild'
import { existsSync, readFileSync, writeFileSync, watch } from 'node:fs'
import { createServer } from 'node:http'
import { extname, resolve } from 'node:path'
const read = (p) => readFileSync(p, 'utf8')
async function bundle() {
  const result = await build({
    entryPoints: ['src/main.tsx'],
    bundle: true,
    write: false,
    minify: true,
    format: 'iife',
    target: 'es2022',
    define: { 'process.env.NODE_ENV': '"production"' },
    legalComments: 'inline',
  })
  const font = readFileSync('src/fonts/geist.woff2').toString('base64')
  const stylesheet =
    read('src/style.css').replace('GEIST_WOFF2', font) +
    read('src/systems.css') +
    read('src/monitor.css')
  const license = [
    'src/fonts/OFL.txt',
    'node_modules/three/LICENSE',
    ...['react', 'react-dom', 'scheduler', 'motion', 'framer-motion', 'motion-dom', 'motion-utils'].map(
      (name) => 'node_modules/' + name + '/LICENSE' + (name.includes('motion') ? '.md' : ''),
    ),
  ]
    .map(read)
    .join('\n')
  const html = read('src/index.html')
    .replace('/*CSS*/', () => stylesheet)
    .replace('/*JS*/', () => result.outputFiles[0].text.replaceAll('</script', '<\\/script'))
    .replace('ARMATURE_RENDER', () => readFileSync('art/armature.webp').toString('base64'))
    .replace('BRUSHLESS_RENDER', () => readFileSync('art/brushless.webp').toString('base64'))
    .replace('/*LICENSE*/', () => license)
  writeFileSync('silver-crest.html', html)
}
await bundle()
if (process.argv.includes('--dev')) {
  const root = resolve('.')
  const mime = {
    '.html': 'text/html;charset=utf-8',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.woff2': 'font/woff2',
    '.pdf': 'application/pdf',
    '.csv': 'text/csv;charset=utf-8',
    '.md': 'text/markdown;charset=utf-8',
  }
  let pending
  watch('src', { recursive: true }, () => {
    clearTimeout(pending)
    pending = setTimeout(() => bundle().catch(console.error), 100)
  })
  createServer((req, res) => {
    const pathname = decodeURIComponent((req.url || '/').split('?')[0])
    const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
    const file = resolve(root, rel)
    const type = mime[extname(file).toLowerCase()]
    if (!type || !file.startsWith(root + '/') || !existsSync(file)) {
      res.writeHead(404).end()
      return
    }
    res
      .writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' })
      .end(readFileSync(file))
  }).listen(3000, '0.0.0.0', () =>
    console.log('Landing page at http://localhost:3000 (simulator at /silver-crest.html)'),
  )
}
