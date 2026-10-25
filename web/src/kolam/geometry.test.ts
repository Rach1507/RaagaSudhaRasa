import { describe, expect, it } from 'vitest'
import { FIRST_STROKE_AT, hitSector, inkCentre, innerRingCentre, meanPoint, petalTips, scheduleStrokes, sectorAngle, sectorOfAngle, strokeSectors, TOTAL_DRAW_SECONDS, type Stroke } from './geometry'
import { LOTUS } from './lotus'

const centre = { x: 500, y: 500 }
const radius = 300
const at = (sector: number, r: number, offsetDeg = 0) => {
  const a = sectorAngle(sector) + (offsetDeg * Math.PI) / 180
  return { x: centre.x + r * Math.cos(a), y: centre.y + r * Math.sin(a) }
}

describe('sector hit-test', () => {
  it('maps a point inside each 30° wedge to its chakra (Indu on top, clockwise)', () => {
    for (let sector = 0; sector < 12; sector++) {
      expect(hitSector(at(sector, 200), centre, radius)).toBe(sector)
      expect(hitSector(at(sector, 200, 14), centre, radius)).toBe(sector)
      expect(hitSector(at(sector, 200, -14), centre, radius)).toBe(sector)
    }
  })

  it('crosses into the neighbour past 15°', () => {
    expect(hitSector(at(0, 200, 16), centre, radius)).toBe(1)
    expect(hitSector(at(0, 200, -16), centre, radius)).toBe(11)
  })

  it('maps nothing outside the radius', () => {
    expect(hitSector(at(3, radius + 1), centre, radius)).toBeNull()
    expect(hitSector(at(3, radius - 1), centre, radius)).toBe(3)
  })

  it('sector 0 is straight up, sector 3 is east, sector 6 is down', () => {
    expect(sectorOfAngle(-Math.PI / 2)).toBe(0)
    expect(sectorOfAngle(0)).toBe(3)
    expect(sectorOfAngle(Math.PI / 2)).toBe(6)
    expect(sectorOfAngle(Math.PI)).toBe(9)
  })
})

describe('stroke → sector', () => {
  it('assigns by the midpoint angle, not the endpoints', () => {
    const east = at(3, 150)
    const north = at(0, 150)
    // A stroke whose ends sit north but whose middle point sits east belongs east.
    const bent: Stroke = [
      [north.x, north.y],
      [east.x, east.y],
      [north.x + 1, north.y],
    ]
    const straightNorth: Stroke = [
      [north.x, north.y],
      [north.x, north.y - 10],
      [north.x, north.y - 20],
    ]
    expect(strokeSectors([bent, straightNorth], centre)).toEqual([3, 0])
  })

  it('finds twelve petals in the lotus trace', () => {
    const ink = inkCentre(LOTUS.strokes)
    const sectors = new Set(strokeSectors(LOTUS.strokes, ink))
    expect(sectors.size).toBe(12)
    const tips = petalTips(LOTUS.strokes, ink)
    expect(tips).toHaveLength(12)
    expect(Math.hypot(meanPoint(tips).x - ink.x, meanPoint(tips).y - ink.y)).toBeLessThan(60)
  })

  it('centres the pad on the inner petal ring, left of the tip mean', () => {
    const inner = innerRingCentre(LOTUS.strokes)
    const ink = inkCentre(LOTUS.strokes)
    const tipMean = meanPoint(petalTips(LOTUS.strokes, ink))
    expect(inner.x).toBeLessThan(tipMean.x)
    expect(Math.hypot(inner.x - ink.x, inner.y - ink.y)).toBeLessThan(20)
  })
})

describe('drawing schedule', () => {
  it('starts at 0.3 s and finishes in about 2.4 s for any trace', () => {
    const schedule = scheduleStrokes(LOTUS.strokes, inkCentre(LOTUS.strokes), 3)
    expect(schedule.strokes).toHaveLength(LOTUS.strokes.length)
    expect(Math.min(...schedule.strokes.map((s) => s.start))).toBe(FIRST_STROKE_AT)
    expect(schedule.end).toBeGreaterThan(FIRST_STROKE_AT + TOTAL_DRAW_SECONDS * 0.9)
    expect(schedule.end).toBeLessThan(FIRST_STROKE_AT + TOTAL_DRAW_SECONDS * 1.5)
    expect(schedule.strokes.every((s) => s.duration >= 0.08)).toBe(true)
  })

  it('deals strokes round-robin so no lane idles', () => {
    const strokes: Stroke[] = Array.from({ length: 6 }, (_, i) => {
      const p = at(i * 2, 100)
      return [
        [p.x, p.y],
        [p.x + 50, p.y],
      ]
    })
    const schedule = scheduleStrokes(strokes, centre, 3)
    const starts = schedule.strokes.map((s) => s.start)
    expect(starts.filter((s) => s === FIRST_STROKE_AT)).toHaveLength(3)
  })
})
