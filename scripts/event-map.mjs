import sharp from 'sharp'
import earth from '../src/map/earth.json' with { type: 'json' }

// Small equirectangular backdrop for place markers when the photo is unavailable.
const map = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="500" viewBox="-18000 -9000 36000 18000">
  <path d="${earth.land}" fill="#427580" fill-rule="evenodd"/>
  <path d="${earth.lakes}" fill="#133244" fill-rule="evenodd"/>
</svg>`
await sharp(Buffer.from(map)).webp({quality: 90}).toFile('public/event-map.webp')
