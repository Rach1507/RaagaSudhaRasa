import { describe, expect, it } from 'vitest'
import { GEOMETRIC_LOTUS, GEOMETRIC_PINWHEEL } from './geometric'
import { innerRingCentre, petalTips, sectorAngle, strokeSectors } from './geometry'

const centre = { x: 500, y: 500 }
const angleOf = (p: { x: number; y: number }) => Math.atan2(p.y - centre.y, p.x - centre.x)
const degreesBetween = (a: number, b: number) => Math.abs((((a - b) * 180) / Math.PI + 540) % 360) - 180

describe('geometric lotus', () => {
  it('puts one outer petal tip on each of the twelve sector centres', () => {
    const tips = petalTips(GEOMETRIC_LOTUS.strokes, centre)
    tips.forEach((tip, sector) => expect(Math.abs(degreesBetween(angleOf(tip), sectorAngle(sector)))).toBeLessThan(0.5))
  })

  it('lands the centre pad on the exact centre', () => {
    const pad = innerRingCentre(GEOMETRIC_LOTUS.strokes, 150, 5, 12)
    expect(pad.x).toBeCloseTo(500, 0)
    expect(pad.y).toBeCloseTo(500, 0)
  })

  it('gives every sector at least two petals to tint (one outer, one inner)', () => {
    const counts = new Array(12).fill(0)
    for (const sector of strokeSectors(GEOMETRIC_LOTUS.strokes, centre)) counts[sector]++
    counts.forEach((n) => expect(n).toBeGreaterThanOrEqual(2))
  })

  it('stays inside the 1000-wide box like the traced kolams', () => {
    for (const data of [GEOMETRIC_LOTUS, GEOMETRIC_PINWHEEL])
      for (const stroke of data.strokes)
        for (const [x, y] of stroke) {
          expect(x).toBeGreaterThanOrEqual(0)
          expect(x).toBeLessThanOrEqual(data.w)
          expect(y).toBeGreaterThanOrEqual(0)
          expect(y).toBeLessThanOrEqual(data.h)
        }
  })
})
