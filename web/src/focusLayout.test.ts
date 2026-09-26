import { describe, expect, it } from 'vitest'
import { labelAlign, PANEL_WIDTH, ring1Angle, ring2Angle, ringGeometry } from './focusLayout'

describe('ringGeometry', () => {
  it('keeps the outer ring inside the stage on a laptop with the panel open', () => {
    const g = ringGeometry({ w: 1280, h: 800, panelOpen: true })
    expect(g.cx).toBe((1280 - PANEL_WIDTH) / 2)
    expect(g.cx - g.r2).toBeGreaterThanOrEqual(110)
    expect(g.cy + g.r2).toBeLessThanOrEqual(800 - 44)
    expect(g.r1).toBeLessThan(g.r2)
    expect(g.r2).toBeLessThan(g.r3)
  })

  it('shrinks but never below the floor on a small stage', () => {
    const g = ringGeometry({ w: 800, h: 600, panelOpen: true })
    expect(g.scale).toBeGreaterThanOrEqual(0.6)
    expect(g.r1).toBeGreaterThanOrEqual(110)
    expect(g.small).toBe(true)
  })
})

describe('angles', () => {
  it('ring 1 starts at the top and ring 2 faces away from an open panel', () => {
    expect(ring1Angle(0, 6)).toBe(-90)
    expect(ring1Angle(3, 6)).toBe(90)
    expect(ring2Angle(0, 1, true)).toBe(180)
    const three = [0, 1, 2].map((i) => ring2Angle(i, 3, true))
    expect(Math.min(...three)).toBeGreaterThanOrEqual(110)
    expect(Math.max(...three)).toBeLessThanOrEqual(250)
  })
})

describe('labelAlign', () => {
  it('places labels outside the ring, dropping below when a left label would clip', () => {
    expect(labelAlign(0, 500, 60)).toEqual({ halign: 'right', valign: 'center' })
    expect(labelAlign(180, 500, 60)).toEqual({ halign: 'left', valign: 'center' })
    expect(labelAlign(180, 40, 60)).toEqual({ halign: 'center', valign: 'bottom' })
    expect(labelAlign(-90, 500, 60)).toEqual({ halign: 'center', valign: 'top' })
  })
})
