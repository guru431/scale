import { copyFile, mkdir, mkdtemp, readdir, rename, rm, unlink } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'

export const scenes = 'asteroids cambrian cretaceous devonian disk earth forest hothouse human jurassic lava ocean oort permian reef rings savanna sea snow triassic'.split(' ')

// Render the entire set before replacing any existing files. Leave unrelated artwork alone.
export async function publishArt(render) {
  const parent = resolve('.tmp')
  await mkdir(parent, { recursive: true })
  const root = await mkdtemp(join(parent, 'art-set-'))
  const staged = join(root, 'staged')
  const originals = join(root, 'originals')
  const replaced = []
  let safeToClean = true
  try {
    await mkdir(staged)
    await render(staged)
    for (const entry of await readdir(staged, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue
      const src = join(entry.parentPath, entry.name)
      const name = relative(staged, src)
      const dest = resolve('public', name)
      const backup = join(originals, name)
      await mkdir(dirname(dest), { recursive: true })
      await mkdir(dirname(backup), { recursive: true })
      const saved = await copyFile(dest, backup).then(() => backup, error => {
        if (error.code !== 'ENOENT') throw error
      })
      await rename(src, dest)
      replaced.push({ dest, saved })
    }
  } catch (error) {
    safeToClean = false
    const failures = [error]
    for (const { dest, saved } of replaced.reverse()) {
      try {
        if (saved) await copyFile(saved, dest)
        else await unlink(dest)
      } catch (rollback) { failures.push(rollback) }
    }
    if (failures.length > 1) throw new AggregateError(failures, 'Recovery files kept in ' + originals)
    safeToClean = true
    throw error
  } finally {
    if (safeToClean && dirname(root) === parent) await rm(root, { recursive: true })
  }
}
