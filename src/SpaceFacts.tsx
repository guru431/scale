import { cosmology } from './data/landmarks'
import { years, LY as lightYear } from './scale'
import type { SolarObject } from './data/solar'
import { AU_KM, number } from './scale'
import { distance } from './catalog'
import { useLocale } from './locale'
import { elements } from './orbits'

export function SpaceFacts({ body: b }: { body: SolarObject }) {
  const { lang, t } = useLocale()
  const { star, minor, deep, redshift } = b
  const model=redshift!=null && redshift>0 ? cosmology(redshift) : null
  const fmt = (n: number) => n.toLocaleString(lang, { maximumSignificantDigits: 4 })
  const pos:[number,number]|undefined = star ? [star[3],star[4]] : deep ? [deep[5],deep[6]] : undefined
  const mag = star?.[6] ?? deep?.[11]
  const abs = star?.[7] ?? minor?.[8]
  const angle = minor?.[5] ?? elements[b.id]?.[1]
  const ids = star ? [star[0] > 0 && 'HIP ' + star[0],star[12] && 'HD ' + star[12],star[13] && 'HR ' + star[13],star[14]].filter(Boolean) :
    deep ? [deep[1] && 'M' + deep[1],deep[0]].filter(Boolean) : []
  return <>
    {b.hostAxis != null && <><dt>{t.hostAxis}</dt><dd>{fmt(b.hostAxis)} {t.au}</dd></>}
    {ids.length > 0 && <><dt>{t.catalogNumbers}</dt><dd>{ids.join(' · ')}</dd></>}
    {pos && <><dt>{t.coordinate} · J2000</dt><dd>{number(pos[0],5,lang)}° · {number(pos[1],5,lang)}°</dd></>}
    {star && <>
      <dt>{t.spectral}</dt><dd>{star[8]}</dd>
      {star[9] != null && <><dt>B − V</dt><dd>{fmt(star[9])}</dd></>}
      <dt>{t.motion}</dt><dd>{fmt(Math.hypot(star[10],star[11]))} {t.mas}</dd>
    </>}
    {mag != null && <><dt>{t.magnitude} · V</dt><dd>{fmt(mag)}</dd></>}
    {deep && <>
      {deep[12] != null && <><dt>{t.magnitude} · B</dt><dd>{fmt(deep[12])}</dd></>}
      {deep[10] && <><dt>{t.shape}</dt><dd>{deep[10]}</dd></>}
      {deep[7] && <><dt>{t.widthAngle}</dt><dd>{fmt(deep[7])}′{deep[8] && ' × ' + fmt(deep[8]) + '′'}</dd></>}
      {deep[9] != null && <><dt>{t.positionAngle}</dt><dd>{fmt(deep[9])}°</dd></>}
    </>}
    {model && <>
      <dt>ΛCDM · {t.flight}</dt><dd>{years(model.lookback,lang)}</dd>
      <dt>{t.emitted}</dt><dd>{years(model.age,lang)}</dd>
      <dt>{t.angularDistance}</dt><dd>{number(model.angular/lightYear/1e6,3,lang)} {t.mly}</dd>
      <dt>1″</dt><dd>≈ {number(model.kpc,4,lang)} {t.kpcUnit}</dd>
    </>}
    {redshift != null && <><dt>{t.redshift}</dt><dd>{number(redshift,6,lang)}</dd></>}
    {abs != null && <><dt>{t.absoluteMag} · {minor ? 'H' : 'V'}</dt><dd>{fmt(abs)}</dd></>}
    {minor && <>
      {minor[9] != null && <><dt>{t.albedo}</dt><dd>{fmt(minor[9])}</dd></>}
      {minor[10] != null && <><dt>{t.spin}</dt><dd>{fmt(minor[10])} {t.hoursUnit}</dd></>}
    </>}
    {angle != null && <><dt>{t.inclination}</dt><dd>{fmt(angle)}°</dd></>}
    {b.eccentricity != null && <><dt>{t.eccentricity}</dt><dd>{fmt(b.eccentricity)}</dd></>}
    {b.toAu && <><dt>{t.radialWidth}</dt><dd>{distance(b.toAu - b.au, !!b.parent, lang)}</dd></>}
    {b.kind === 'moon' && <><dt>{t.lunarScale}</dt><dd>{fmt(b.au * AU_KM / 384400)}</dd></>}
    {!b.parent && ['planet','asteroid','comet','dwarf','probe'].includes(b.kind) &&
      <><dt>{t.flux}</dt><dd>{fmt(100 / (b.au * b.au))} % {t.earthFlux}</dd></>}
  </>
}
