import { describe, expect, it } from 'vitest'
import { janyaFanSlot, melakartaAngle, polar, wedgeAt, wedgeMidAngle, WEDGE_INNER_RADIUS, WEDGE_OUTER_RADIUS } from './wheelGeometry'

describe('wheel geometry', () => {
  it('chakra 1 is at 12 o’clock and numbering runs clockwise', () => {
    const top = polar(wedgeMidAngle(1), 500)
    expect(top.y).toBeLessThan(0)
    expect(Math.abs(top.x)).toBeLessThan(140)
    const right = polar(wedgeMidAngle(4), 500)
    expect(right.x).toBeGreaterThan(400)
  })

  it('wedgeAt inverts melakartaAngle for all 72 and ignores points outside the annulus', () => {
    for (let n = 1; n <= 72; n++) {
      expect(wedgeAt(polar(melakartaAngle(n), (WEDGE_INNER_RADIUS + WEDGE_OUTER_RADIUS) / 2))).toBe(Math.ceil(n / 6))
    }
    expect(wedgeAt({ x: 0, y: 0 })).toBeUndefined()
    expect(wedgeAt(polar(0, WEDGE_OUTER_RADIUS + 50))).toBeUndefined()
  })

  it('fan slots move outward as an arc fills and never repeat', () => {
    const slots = Array.from({ length: 110 }, (_, i) => janyaFanSlot(0, i))
    const radii = slots.map((s) => s.radius)
    for (let i = 1; i < radii.length; i++) expect(radii[i]).toBeGreaterThanOrEqual(radii[i - 1])
    expect(new Set(radii).size).toBeGreaterThan(5)
    const keys = new Set(slots.map((s) => `${s.radius}:${s.angle.toFixed(4)}`))
    expect(keys.size).toBe(slots.length)
  })
})
