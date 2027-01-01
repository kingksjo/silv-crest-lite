import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
mkdirSync('../scratch', { recursive: true })
const result = await build({
  entryPoints: ['src/studio/model.ts'],
  bundle: true,
  write: false,
  format: 'esm',
  external: ['three', 'three/*'],
})
const path = new URL('./assembly.mjs', import.meta.url)
writeFileSync(path, result.outputFiles[0].text)
const { appliance, pose } = await import(path)
global.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
for (const opt of [false, true]) {
  const a = appliance(opt)
  a.base.scale.setScalar(0.001)
  for (const view of ['Cutaway', 'Exterior', 'Motor', 'Exploded', 'Blades']) {
    pose(a, view, 0.28)
    const data = await new GLTFExporter().parseAsync(a.base, { binary: true })
    writeFileSync('../scratch/' + (opt ? 'optimized' : 'existing') + view + '.glb', new Uint8Array(data))
  }
}
