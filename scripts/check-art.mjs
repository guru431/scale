import { mkdir, mkdtemp, copyFile, readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { strict as assert } from 'node:assert'
import sharp from 'sharp'
import { scenes } from './art-set.mjs'

// Exercise the destructive packer only against generated sheets in an isolated tree.
await mkdir('.tmp', {recursive:true})
const root = await mkdtemp(resolve('.tmp/art-'))
const script = resolve('scripts/illustrations.mjs')
const sample = async (width,height) => sharp({create:{width,height,channels:3,background:'#125678'}}).png().toBuffer()
const valid = await sample(1536,1024)
for (const kind of ['small','large','extra','alias','truncated','valid']) {
  const cwd = join(root,kind)
  await mkdir(join(cwd,'public'), {recursive:true})
  await copyFile('public/mark.svg',join(cwd,'public','mark.svg'))
  const tiny = await sample(30,10)
  for (const scene of scenes) await writeFile(join(cwd,scene + '.png'),tiny)
  for (let n=1;n<=11;n++) await writeFile(join(cwd,'atlas'+n+'.png'),valid)
  if (kind === 'extra') await writeFile(join(cwd,'atlas12.png'),valid)
  if (kind === 'alias') await writeFile(join(cwd,'atlas01.png'),valid)
  if (kind === 'small') await writeFile(join(cwd,'atlas9.png'),await sample(768,512))
  if (kind === 'large') await writeFile(join(cwd,'atlas9.png'),await sample(3072,2048))
  const prior = join(cwd,'public/events/disk.webp')
  if (kind === 'truncated') {
    await mkdir(join(cwd,'public/events'))
    await writeFile(prior, 'original')
    await writeFile(join(cwd,'atlas9.png'),valid.subarray(0, Math.floor(valid.length / 2)))
  }
  const result = spawnSync(process.execPath,[script,cwd],{cwd,encoding:'utf8',timeout:30000,windowsHide:true})
  if (kind === 'valid') {
    assert.equal(result.status,0,result.stderr)
    assert.equal((await readdir(join(cwd,'public/events'))).length,66)
    assert.equal((await readdir(join(cwd,'public/scenes'))).length,20)
  } else if (kind === 'truncated') {
    assert.equal(result.status,1,result.stderr)
    assert.match(result.stderr,/read error|corrupt|end of/i)
    assert.equal(await readFile(prior,'utf8'),'original')
    assert.deepEqual(await readdir(join(cwd,'public/events')),['disk.webp'])
    assert.deepEqual((await readdir(join(cwd,'public'))).sort(),['events','mark.svg'])
  } else {
    assert.equal(result.status,1,result.stderr)
    assert.match(result.stderr, {
      small: /atlas9\.png must be 1536 × 1024/, large: /atlas9\.png must be 1536 × 1024/,
      extra: /Unexpected or duplicate PNG: atlas12\.png/, alias: /Unexpected or duplicate PNG: atlas01\.png/,
    }[kind])
    assert.deepEqual(await readdir(join(cwd,'public')),['mark.svg'])
  }
  console.log(kind,'ok')
}

const cwd = join(root,'planets')
await mkdir(join(cwd,'public/planets'), {recursive:true})
const previous = join(cwd,'public/planets/sun.webp')
await writeFile(previous, 'original')
await writeFile(join(cwd,'tiny.png'), await sample(32,16))
const mock = join(cwd,'fetch.mjs')
await writeFile(mock, `import { readFile } from 'node:fs/promises'
const png = await readFile('tiny.png')
globalThis.fetch = async url => {
  console.log('fetch',url.split('/').pop())
  return new Response(process.env.BAD_STARS && url.endsWith('stars_milky_way.jpg') ? 'bad' : png)
}`)
const run = bad => spawnSync(process.execPath,['--import','./fetch.mjs',resolve('scripts/planets.mjs')],{
  cwd,env:{...process.env,BAD_STARS:bad},encoding:'utf8',timeout:30000,windowsHide:true,
})
const bad = run('yes')
assert.equal(bad.status,1,bad.stderr)
assert.equal(await readFile(previous,'utf8'),'original')
assert.deepEqual(await readdir(join(cwd,'public/planets')),['sun.webp'])
const stars = join(cwd,'.art-cache/2k_stars_milky_way.jpg')
await assert.rejects(readFile(stars),{code:'ENOENT'})
await writeFile(stars,'corrupt')
const repaired = run('')
assert.equal(repaired.status,0,repaired.stderr)
assert.equal(repaired.stdout.match(/fetch 2k_stars_milky_way.jpg/g)?.length,1)
assert.equal((await readdir(join(cwd,'public/planets'))).length,15)
await sharp(stars).raw().toBuffer()
console.log('damaged texture and retry ok')
