import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'

const files = []
async function collect(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) await collect(path)
    else if (entry.name !== 'sw.js') files.push(path)
  }
}
await collect('dist')
files.sort()
const template = await readFile('scripts/offline-worker.tpl', 'utf8')
const digest = createHash('sha256').update(template)
for (const file of files) digest.update(file).update(await readFile(file))
const urls = files.map((file) => '/' + relative('dist', file).split(sep).join('/'))
await writeFile(
  'dist/sw.js',
  template
    .replace('__VERSION__', digest.digest('hex').slice(0, 16))
    .replace('__FILES__', JSON.stringify(urls)),
)
