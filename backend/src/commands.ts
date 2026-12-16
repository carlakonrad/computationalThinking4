import { type BoardObject, deleteObject, insertObject, updateObject } from './storage.js'

// A change to the objects on a board. It is passed on unchanged to everyone else, then saved.
export type Command =
  | { type: 'add'; object: BoardObject }
  | { type: 'update'; id: string; changes: Record<string, unknown> }
  | { type: 'remove'; id: string }

// Only these fields may be changed. Everything else is dropped,
// otherwise an update with "board_id" would move the object onto another board.
const EDITABLE = ['x', 'y', 'width', 'height', 'text', 'fontSize', 'bold', 'color']

// Updates are saved once nothing changed for SAVE_DELAY, so dragging or typing
// does not write to the database once per pixel or letter. Adding and removing are saved at once.
const SAVE_DELAY = 300
const pendingUpdates = new Map<string, { changes: Record<string, unknown>; timer: ReturnType<typeof setTimeout> }>()

// Returns undefined for anything that is not a valid command.
export function parseCommand(message: any): Command | undefined {
  if (message?.type === 'add' && typeof message.object?.id === 'string') return { type: 'add', object: message.object }
  if (message?.type === 'remove' && typeof message.id === 'string') return { type: 'remove', id: message.id }
  if (message?.type === 'update' && typeof message.id === 'string' && message.changes && typeof message.changes === 'object') {
    const changes = Object.fromEntries(Object.entries(message.changes).filter(([key]) => EDITABLE.includes(key)))
    return { type: 'update', id: message.id, changes }
  }
  return undefined
}

function scheduleUpdate(boardId: string, id: string, changes: Record<string, unknown>) {
  const pending = pendingUpdates.get(id)
  clearTimeout(pending?.timer)
  const merged = { ...pending?.changes, ...changes }
  const timer = setTimeout(() => {
    pendingUpdates.delete(id)
    report(updateObject(boardId, id, merged))
  }, SAVE_DELAY)
  pendingUpdates.set(id, { changes: merged, timer })
}

export function saveCommand(boardId: string, command: Command) {
  if (command.type === 'add') report(insertObject(boardId, command.object))
  if (command.type === 'update') scheduleUpdate(boardId, command.id, command.changes)
  if (command.type === 'remove') {
    clearTimeout(pendingUpdates.get(command.id)?.timer)
    pendingUpdates.delete(command.id)
    report(deleteObject(boardId, command.id))
  }
}

// Saving happens in the background; a failed save must not crash the server.
function report(saving: Promise<unknown>) {
  saving.catch(error => console.error('Saving failed:', error))
}
