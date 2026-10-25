import { describe, expect, it } from 'vitest'
import { toModel, transformFor } from './world'

describe('world transform', () => {
  it('maps model to screen as pan + zoom·model and back', () => {
    const viewport = { pan: { x: 40, y: -12 }, zoom: 1.5 }
    expect(transformFor(viewport)).toBe('translate(40px, -12px) scale(1.5)')
    const model = { x: 200, y: 100 }
    const screen = { x: viewport.pan.x + viewport.zoom * model.x, y: viewport.pan.y + viewport.zoom * model.y }
    expect(toModel(screen, viewport)).toEqual(model)
  })
})
