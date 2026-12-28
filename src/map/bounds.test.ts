import { describe, expect, it } from 'vitest'
import { box, contains, fit, project, span, transform, world } from './bounds'

describe('Фильтр карты', () => {
  it('включает края прямоугольника, выделенного в обратную сторону', () => {
    const region = box(world, { x: 0.75, y: 0.75 }, { x: 0.25, y: 0.25 })
    expect(contains(region, 45, -90)).toBe(true)
    expect(contains(region, -45, 90)).toBe(true)
    expect(contains(region, -46, 0)).toBe(false)
    expect(contains(region, 0, 91)).toBe(false)
  })

  it('сохраняет при масштабировании точку под пальцами', () => {
    const anchor = project(world, 37, 52)
    const target = { x: 0.25, y: 0.75 }
    const view = transform(world, anchor, target, 4)
    const point = project(view, 37, 52)
    expect(point.x).toBeCloseTo(target.x)
    expect(point.y).toBeCloseTo(target.y)
  })

  it('выделяет область поперёк 180° и возвращается к ней при открытии', () => {
    const pacific = { lon: 180, lat: 0, zoom: 2 }
    const region = box(pacific, { x: 0.25, y: 0.25 }, { x: 0.75, y: 0.75 })
    expect(span(region)).toBe(90)
    expect(contains(region, -18, 178)).toBe(true)
    expect(contains(region, 20, -156)).toBe(true)
    expect(contains(region, 0, 0)).toBe(false)
    expect(project(fit(region), 180, 0)).toEqual({ x: 0.5, y: 0.5 })
  })

  it('различает один меридиан и полную окружность после прокрутки', () => {
    const region = box({ ...world, lon: 100 }, { x: 0, y: 0 }, { x: 1, y: 1 })
    expect(span(region)).toBe(360)
    expect(contains(region, 0, 0)).toBe(true)
  })
})
