// Render spherical markers from equirectangular textures by Solar System Scope (CC BY 4.0).
// Only needed for regenerating the checked-in WebP assets.
import { publishArt } from './art-set.mjs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

await mkdir('.art-cache', { recursive: true })
async function load(key) {
  const name = '2k_' + key + (key.endsWith('alpha') ? '.png' : '.jpg')
  const file = '.art-cache/' + name
  try {
    const data = await readFile(file)
    await sharp(data).raw().toBuffer()
    return data
  } catch {
    const response = await fetch('https://www.solarsystemscope.com/textures/download/' + name, { signal: AbortSignal.timeout(45000) })
    if (!response.ok) throw Error(name + ' ' + response.status)
    const texture = Buffer.from(await response.arrayBuffer())
    await sharp(texture).raw().toBuffer()
    await writeFile(file, texture)
    return texture
  }
}

async function sampler(key) {
  const { data, info } = await sharp(await load(key)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return (u, v) => {
    const x = Math.floor(((u % 1 + 1) % 1) * info.width)
    const y = Math.min(info.height - 1, Math.floor(v * info.height))
    return data.subarray((y * info.width + x) * 4, (y * info.width + x + 1) * 4)
  }
}

async function render(key, output) {
  const name = key.split('_')[0]
  const texture = await sampler(key)
  const clouds = name === 'earth' && await sampler('earth_clouds')
  const rings = name === 'saturn' && await sampler('saturn_ring_alpha')
  const size = rings ? 1024 : 640
  const pixels = Buffer.alloc(size ** 2 * 4)
  const tilt = rings ? 0.39 : name === 'jupiter' ? 0.09 : name === 'uranus' ? 1.65 : -0.21
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)]
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const fx = ((px + 0.5) / size - 0.5) * (rings ? 4.9 : 2)
      const fy = ((py + 0.5) / size - 0.5) * (rings ? 4.9 : 2)
      const x = cos * fx - sin * fy
      const y = sin * fx + cos * fy
      const r2 = x * x + y * y
      const index = (py * size + px) * 4
      if (r2 <= 1) {
        const z = Math.sqrt(1 - r2)
        const u = Math.atan2(x, z) / (Math.PI * 2) + (name === 'earth' ? 0.55 : 0.62)
        const v = Math.asin(y) / Math.PI + 0.5
        const base = texture(u, v)
        const vapor = clouds ? clouds(u, v)[0] / 255 : 0
        const day = Math.max(0, -0.72 * fx - 0.34 * fy + 0.6 * z)
        const light = name === 'sun' ? (0.73 + z * 0.42) : 0.055 + 1.13 * day ** 0.57
        for (let c = 0; c < 3; c++) {
          const glow = clouds ? (1 - z) ** 3 * [60, 170, 260][c] : 0
          pixels[index + c] = Math.min(255, ((1 - vapor) * base[c] + vapor * 255 + glow) * light)
        }
        pixels[index + 3] = 255
      }
      if (rings && (r2 >= 1 || y > 0)) {
        const distance = Math.hypot(x, y / 0.32)
        if (distance < 1.15 || distance >= 2.35) continue
        const ring = rings((distance - 1.15) / 1.2, 0.5)
        const a = ring[3] / 255
        const brightness = x > 0 && y < 0 && y > -0.17 ? 0.15 : 1.25
        for (let c = 0; c < 3; c++) {
          const color = ring[c] * brightness
          pixels[index + c] = Math.min(255, r2 > 1 ? color : pixels[index + c] * (1 - a) + color * a)
        }
        if (r2 > 1) pixels[index + 3] = ring[3]
      }
    }
  }
  await sharp(pixels, { raw: { width: size, height: size, channels: 4 } }).resize(size * 0.75)
    .webp({ quality: 90 }).toFile(output + '/planets/' + name + '.webp')
  console.log(name)
}
const textures = ['sun', 'mercury', 'venus_atmosphere', 'earth_daymap', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'moon', 'ceres_fictional', 'haumea_fictional', 'makemake_fictional', 'eris_fictional']
await publishArt(async output => {
  await mkdir(output + '/planets')
  const results = await Promise.allSettled(textures.map(key => render(key, output)))
  const failed = results.find(r => r.status === 'rejected')
  if (failed) throw failed.reason
  await sharp(await load('stars_milky_way')).webp({ quality: 87 }).toFile(output + '/planets/stars.webp')
})
