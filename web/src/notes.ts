import { jitter } from './handmade'
import { getNotes, type Note, saveNote } from './personalState'
import { COLOR, FONT, RADIUS } from './tokens'
import type { World } from './world'

// Handwritten notes on the board. They live in the world-over layer in model
// coordinates, so they pan and zoom with the kolam and the graph. Press N (or
// the toolbar button), click where the note goes, type; drag to move; an
// empty note removes itself. Saved per page via personalState.ts.
export interface NotesOptions {
  onPlacingChange?: (placing: boolean) => void
}

const DRAG_THRESHOLD = 4

export function createNotes(host: HTMLElement, world: World, options: NotesOptions = {}) {
  host.style.cssText += 'position: absolute; inset: 0; pointer-events: none;'
  let page = 'home'
  let placing = false
  let rendered = false

  function noteElement(note: Note): HTMLElement {
    const el = document.createElement('div')
    el.className = 'board-note'
    el.dataset.noteId = note.id
    el.contentEditable = 'plaintext-only'
    el.spellcheck = false
    el.textContent = note.text
    el.style.cssText = `position: absolute; left: ${note.x}px; top: ${note.y}px; transform: rotate(${note.rot}deg); transform-origin: left top; min-width: 90px; max-width: 280px; padding: 4px 8px; font-family: ${FONT.hand}; font-weight: 600; font-size: 21px; line-height: 1.15; color: ${COLOR.chalk}; white-space: pre-wrap; outline: none; border: 1.5px dashed transparent; border-radius: ${RADIUS.md}px; cursor: grab; pointer-events: auto; user-select: text;`
    el.addEventListener('focus', () => (el.style.borderColor = COLOR.selected))
    el.addEventListener('blur', () => {
      el.style.borderColor = 'transparent'
      commit(el)
    })
    el.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') el.blur()
      event.stopPropagation()
    })
    el.addEventListener('input', () => commit(el, false))
    el.addEventListener('pointerdown', (event) => startDrag(el, event))
    return el
  }

  function noteOf(el: HTMLElement): Note {
    return { id: el.dataset.noteId!, x: parseFloat(el.style.left), y: parseFloat(el.style.top), text: el.textContent ?? '', rot: parseFloat(el.style.transform.replace(/[^-\d.]/g, '')) || 0 }
  }

  // Persist the note; an emptied note is dropped from storage and, once it
  // loses focus, from the board.
  function commit(el: HTMLElement, removeIfEmpty = true): void {
    const note = noteOf(el)
    saveNote(page, note)
    if (removeIfEmpty && !note.text.trim()) el.remove()
  }

  function startDrag(el: HTMLElement, event: PointerEvent): void {
    if (event.button !== 0) return
    const editing = document.activeElement === el
    const startX = event.clientX
    const startY = event.clientY
    const origin = { x: parseFloat(el.style.left), y: parseFloat(el.style.top) }
    let dragging = false
    const move = (e: PointerEvent) => {
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      if (!dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD) return
      if (!dragging) {
        dragging = true
        el.style.cursor = 'grabbing'
        if (editing) el.blur()
      }
      // Screen pixels → model units: divide by the current zoom.
      const zoom = world.viewport().zoom
      el.style.left = `${origin.x + dx / zoom}px`
      el.style.top = `${origin.y + dy / zoom}px`
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      el.style.cursor = 'grab'
      if (dragging) commit(el, false)
      else el.focus()
    }
    if (!editing) event.preventDefault()
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  function render(): void {
    rendered = true
    host.replaceChildren(...getNotes(page).map(noteElement))
  }

  function setPage(pageId: string): void {
    page = pageId
    setPlacing(false)
    render()
  }

  function setPlacing(next: boolean): void {
    if (placing === next) return
    placing = next
    document.body.style.cursor = placing ? 'crosshair' : ''
    options.onPlacingChange?.(placing)
  }

  // A tap on the board in model coordinates; returns true if it placed a note.
  function placeAt(point: { x: number; y: number }): boolean {
    if (!placing) return false
    setPlacing(false)
    const id = `note-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`
    const el = noteElement({ id, x: point.x, y: point.y, text: '', rot: jitter(id, 'rot', 3) })
    host.appendChild(el)
    el.focus()
    return true
  }

  return {
    setPage,
    placeAt,
    render,
    togglePlacing: () => setPlacing(!placing),
    get placing() {
      return placing
    },
    get page() {
      return page
    },
    get rendered() {
      return rendered
    },
  }
}

export type Notes = ReturnType<typeof createNotes>
