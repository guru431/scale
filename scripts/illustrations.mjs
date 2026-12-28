import sharp from 'sharp'
import { mkdir, readFile, readdir } from 'node:fs/promises'
import path from 'node:path'

const folder = process.argv[2]
const names = [
  'disk lava moon ocean microbes snow',
  'continent cambrian fish forest volcano reptile',
  'dinosaur sauropod bird flower asteroid mammal',
  'hominin human city earth space mammoth',
  'early turtle eggs stegosaur atlantic amber',
  'wright eclipse dna launch voyager deep',
  'pluto sputnik mars rover blackhole jwst',
  'farm village writing ruins wall temple',
  'church angkor sail inca book palace',
  'battle quill steam web pigeon dog',
  'ice floes green fern conifers spores',
].join(' ').split(' ')
await mkdir('public/scenes', { recursive: true })
await mkdir('public/events', { recursive: true })
for (const name of await readdir(folder)) {
  if (!name.endsWith('.png')) continue
  const file = path.join(folder, name)
  const atlas = /^atlas(\d+)\.png$/.exec(name)
  if (atlas) {
    for (let n = 0; n < 6; n++) {
      const index = (Number(atlas[1]) - 1) * 6 + n
      await sharp(file).extract({ left: n % 3 * 512 + 5, top: Math.floor(n / 3) * 512 + 5, width: 502, height: 502 })
        .webp({ quality: 87 }).toFile('public/events/' + names[index] + '.webp')
    }
  } else {
    await sharp(file).webp({ quality: 89 }).toFile('public/scenes/' + path.basename(name, '.png') + '.webp')
  }
}

const logo = await readFile('public/mark.svg', 'utf8')
for (const label of [180, 192, 512, 'mask']) {
  const size = label === 'mask' ? 512 : label
  const markSize = size * (label === 'mask' ? 0.62 : 0.76)
  const margin = (size - markSize) / 2
  const svg = logo.replace('width="40" height="40"', 'width="' + markSize + '" height="' + markSize + '" x="' + margin + '" y="' + margin + '"')
  const icon = '<svg width="' + size + '" height="' + size + '" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#080f15"/>' + svg + '</svg>'
  await sharp(Buffer.from(icon)).png().toFile('public/icon-' + label + '.png')
}
