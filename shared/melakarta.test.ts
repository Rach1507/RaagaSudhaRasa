import { describe, expect, it } from 'vitest'
import { generateMelakartas } from './melakarta'

describe('generateMelakartas', () => {
  const melakartas = generateMelakartas()

  it('generates all 72 melakartas', () => {
    expect(melakartas.length).toBe(72)
  })

  it('#15 is Mayamalavagowla (R1 G3 M1 D1 N3)', () => {
    const m = melakartas[14]
    expect(m.name).toBe('Mayamalavagowla')
    expect(m.chakra.number).toBe(3)
    expect(m.chakra.name).toBe('Agni')
    expect(m.swaras).toEqual({ R: 'R1', G: 'G3', M: 'M1', D: 'D1', N: 'N3' })
  })

  it('#29 is Dheerasankarabharanam (R2 G3 M1 D2 N3)', () => {
    const m = melakartas[28]
    expect(m.name).toBe('Dheerasankarabharanam')
    expect(m.chakra.number).toBe(5)
    expect(m.chakra.name).toBe('Bana')
    expect(m.swaras).toEqual({ R: 'R2', G: 'G3', M: 'M1', D: 'D2', N: 'N3' })
  })

  it('#65 is Mechakalyani (R2 G3 M2 D2 N3)', () => {
    const m = melakartas[64]
    expect(m.name).toBe('Mechakalyani')
    expect(m.chakra.number).toBe(11)
    expect(m.chakra.name).toBe('Rudra')
    expect(m.swaras).toEqual({ R: 'R2', G: 'G3', M: 'M2', D: 'D2', N: 'N3' })
  })
})
