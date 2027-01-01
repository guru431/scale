import { annualClimate, climateSlices, climateSources, oxygenBins } from './data/climate'
import { MA } from './data/periods'
import { absoluteTime, number, years } from './scale'
import { useLocale } from './locale'

export function climateAt(age: number, today: number) {
  const year = age < 1000 ? new Date(absoluteTime(age, today)).getUTCFullYear() : 0
  if (year >= 1850) {
    const sample = Math.min(year, 1849 + annualClimate.length)
    const [temp, error, co2, offset] = annualClimate[sample - 1850]!
    return { kind: 'annual' as const, sample, carbonYear: sample + offset, temp, error, co2, oxygen: 20.95 }
  }
  const ma = age / MA
  if (ma > 541) {
    const era = ma > 4031 ? 'hadean' : ma > 2500 ? 'archean' : 'proterozoic'
    return { kind: 'early', era } as const
  }
  const [oxygen, min, max] = oxygenBins[Math.floor(ma / 5)]!
  const i = climateSlices.findIndex(s => ma <= s[0])
  const slice = climateSlices[i]
  return { kind: 'fossil' as const, oxygen, min, max, slice, younger: climateSlices[i - 1]?.[0] ?? 0,
    temp: slice?.[1], co2: slice?.[4] }
}

export function Climate({ age, today, compact = false }: { age: number; today: number; compact?: boolean }) {
  const { t, lang } = useLocale()
  const data = climateAt(age, today)
  const fmt = (n: number) => number(n, 1, lang)
  const source = climateSources
  const summary = data.kind === 'early' ? t[data.era] : [
    data.temp != null && '≈ ' + fmt(data.temp) + ' °C',
    'O₂ ' + number(data.oxygen, 2, lang) + '%',
    data.co2 != null && 'CO₂ ' + number(data.co2, 0, lang) + ' ppm',
    data.kind === 'annual' && String(data.sample),
  ].filter(Boolean).join(' · ')
  if (compact) return <small className="climate-line" title={t.climateTitle}>{summary}</small>
  return <section className="climate-data">
    <strong>{t.climateTitle}</strong>
    <p>{summary}</p>
    {data.kind === 'early' ? <>
      <small>{t[data.era === 'archean' ? 'archeanAir' : data.era === 'proterozoic' ? 'proterozoicAir' : 'hadeanAir']}</small>
      <a href={source[data.era]} target="_blank" rel="noreferrer">{t.source} ↗</a>
    </> : data.kind === 'annual' ? <>
      <small>{t.globalTemperature} · {data.sample} · ≈ {fmt(data.temp)} °C</small>
      <small>{t.anomaly} · {data.temp >= 14 ? '+' : ''}{number(data.temp-14,2,lang)} ± {number(data.error,2,lang)} °C</small>
      <small>{t.dryAir} · N₂ ≈ 78% · O₂ ≈ {number(20.95, 2, lang)}% · Ar ≈ {number(.93, 2, lang)}%</small>
      <small>CO₂ · {data.carbonYear} · {fmt(data.co2)} ppm · {t.partsMillion}</small>
      <div><a href={source.temperature} target="_blank" rel="noreferrer">HadCRUT5 ↗</a>
        <a href={source.baseline} target="_blank" rel="noreferrer">IPCC ↗</a>
        <a href={source.carbon} target="_blank" rel="noreferrer">NOAA / EPA · OWID ↗</a>
        <a href={source.air} target="_blank" rel="noreferrer">NOAA ↗</a></div>
    </> : <>
      {data.slice ? <>
        <small>{t.climateSlice} · {years(data.slice[0] * MA,lang)} – {data.younger ? years(data.younger * MA, lang) : t.today}</small>
        <small>{t.globalTemperature} · {fmt(data.slice[2])}–{fmt(data.slice[3])} °C</small>
        <small>CO₂ · {number(data.slice[5],0,lang)}–{number(data.slice[6],0,lang)} ppm · {t.partsMillion}</small>
        <small>{t.climateLimits} <a href={source.phan} target="_blank" rel="noreferrer">PhanDA · Judd et al. (2024) ↗</a></small>
      </> : <small>{t.noTemperature}</small>}
      <small>O₂ · {data.min}–{data.max}% · {t.oxygenLimits} <a href={source.oxygen} target="_blank" rel="noreferrer">Mills et al. (2023) ↗</a></small>
    </>}
  </section>
}
