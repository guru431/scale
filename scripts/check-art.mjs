import { mkdir, mkdtemp, copyFile, readdir, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { strict as assert } from 'node:assert'
import sharp from 'sharp'

// Exercise the destructive packer only against generated sheets in an isolated tree.
await mkdir('.tmp', {recursive:true})
const root = await mkdtemp(resolve('.tmp/art-'))
const script = resolve('scripts/illustrations.mjs')
const sample = async (width,height) => sharp({create:{width,height,channels:3,background:'#125678'}}).png().toBuffer()
const valid = await sample(1536,1024)
const scenes = await readdir('public/scenes')
for (const kind of ['small','large','extra','alias','valid']) {
  const cwd = join(root,kind)
  await mkdir(join(cwd,'public'), {recursive:true})
  await copyFile('public/mark.svg',join(cwd,'public','mark.svg'))
  const tiny = await sample(30,10)
  for (const scene of scenes) await writeFile(join(cwd,scene.replace('.webp','.png')),tiny)
  for (let n=1;n<=11;n++) await writeFile(join(cwd,'atlas'+n+'.png'),valid)
  if (kind === 'extra') await writeFile(join(cwd,'atlas12.png'),valid)
  if (kind === 'alias') await writeFile(join(cwd,'atlas01.png'),valid)
  if (kind === 'small') await writeFile(join(cwd,'atlas9.png'),await sample(768,512))
  if (kind === 'large') await writeFile(join(cwd,'atlas9.png'),await sample(3072,2048))
  const result = spawnSync(process.execPath,[script,cwd],{cwd,encoding:'utf8',timeout:30000,windowsHide:true})
  if (kind === 'valid') {
    assert.equal(result.status,0,result.stderr)
    assert.equal((await readdir(join(cwd,'public/events'))).length,66)
    assert.equal((await readdir(join(cwd,'public/scenes'))).length,20)
  } else {
    assert.equal(result.status,1,result.stderr)
    assert.match(result.stderr,/must be 1536|Unexpected or duplicate/)
    assert.deepEqual(await readdir(join(cwd,'public')),['mark.svg'])
  }
  console.log(kind,'ok')
}
