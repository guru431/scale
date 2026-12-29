import { publishArt } from './art-set.mjs'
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
const scenes = 'asteroids cambrian cretaceous devonian disk earth forest hothouse human jurassic lava ocean oort permian reef rings savanna sea snow triassic'.split(' ')
const expected = new Set([...scenes.map(name => name + '.png'),
  ...Array.from({ length: names.length / 6 }, (_, index) => 'atlas' + (index + 1) + '.png')])
const images = (await readdir(folder)).filter(name => /\.png$/i.test(name))
for (const name of images) {
  if (!expected.delete(name)) throw Error('Unexpected or duplicate PNG: ' + name)
  const { width, height, format } = await sharp(path.join(folder, name)).metadata()
  if (format !== 'png') throw Error('Invalid PNG: ' + name)
  if (name.startsWith('atlas') && (width !== 1536 || height !== 1024))
    throw Error(name + ' must be 1536 × 1024')
}
if (expected.size) throw Error('Missing PNG: ' + [...expected].join(', '))

await publishArt(async output => {
  await mkdir(output + '/scenes', { recursive: true })
  await mkdir(output + '/events', { recursive: true })
  for (const name of images) {
    const file = path.join(folder, name)
    const atlas = /^atlas(\d+)\.png$/.exec(name)
    if (atlas) {
      for (let n = 0; n < 6; n++) {
        const index = (Number(atlas[1]) - 1) * 6 + n
        await sharp(file).extract({ left: n % 3 * 512 + 5, top: Math.floor(n / 3) * 512 + 5, width: 502, height: 502 })
          .webp({ quality: 87 }).toFile(output + '/events/' + names[index] + '.webp')
      }
    } else {
      await sharp(file).webp({ quality: 89 }).toFile(output + '/scenes/' + path.basename(name, '.png') + '.webp')
    }
  }

  const logo = await readFile('public/mark.svg', 'utf8')
  for (const label of [180, 192, 512, 'mask']) {
    const size = label === 'mask' ? 512 : label
    const markSize = size * (label === 'mask' ? 0.62 : 0.76)
    const margin = (size - markSize) / 2
    const svg = logo.replace('width="40" height="40"', 'width="' + markSize + '" height="' + markSize + '" x="' + margin + '" y="' + margin + '"')
    const icon = '<svg width="' + size + '" height="' + size + '" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#080f15"/>' + svg + '</svg>'
    await sharp(Buffer.from(icon)).png().toFile(output + '/icon-' + label + '.png')
  }
})
