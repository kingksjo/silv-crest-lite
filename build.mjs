import { build } from 'esbuild'
import { readFileSync, writeFileSync, watch } from 'node:fs'
import { createServer } from 'node:http'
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
  let pending
  watch('src', { recursive: true }, () => {
    clearTimeout(pending)
    pending = setTimeout(() => bundle().catch(console.error), 100)
  })
  createServer((req, res) => {
    if (!['/', '/silver-crest.html'].includes(req.url)) {
      res.writeHead(404).end()
      return
    }
    res
      .writeHead(200, { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' })
      .end(read('silver-crest.html'))
  }).listen(3000, '0.0.0.0', () => console.log('Local simulator at http://localhost:3000'))
}
