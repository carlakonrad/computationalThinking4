import type { WSContext } from 'hono/ws'
import { parseCommand, saveCommand } from './commands.js'
import type { Member } from './storage.js'

type Point = { x: number; y: number }

// What the others see of one connection: where the mouse is, what is selected,
// and the visible area (its center in canvas coordinates), so others can follow it.
type Presence = { cursor?: Point | null; selectedId?: string | null; view?: Point & { scale: number } }

// One open board in one tab. The same person in two tabs is two peers.
type Peer = Presence & { id: string; user: Member; color: string }
type Connection = { ws: WSContext; peer: Peer }

// Every peer in a room gets its own color for cursor, selection frame and avatar ring.
const COLORS = ['#e8590c', '#d6336c', '#0c8599', '#7048e8', '#2f9e44', '#f08c00']

// One room per board: everyone who has this board open right now.
const rooms = new Map<string, Set<Connection>>()

const isNumber = (value: unknown) => typeof value === 'number' && Number.isFinite(value)
const isPoint = (value: any): value is Point => isNumber(value?.x) && isNumber(value?.y)

function parseJson(data: unknown) {
  try {
    return JSON.parse(String(data))
  }
  catch {
    return undefined
  }
}

// Only the known fields, and only with the right types.
function parsePresence(message: any): Presence {
  const presence: Presence = {}
  if (message.cursor === null) presence.cursor = null
  if (isPoint(message.cursor)) presence.cursor = { x: message.cursor.x, y: message.cursor.y }
  if (message.selectedId === null || typeof message.selectedId === 'string') presence.selectedId = message.selectedId
  if (isPoint(message.view) && isNumber(message.view.scale)) {
    presence.view = { x: message.view.x, y: message.view.y, scale: message.view.scale }
  }
  return presence
}

function broadcast(room: Set<Connection>, message: unknown, except?: Connection) {
  const data = JSON.stringify(message)
  for (const connection of room) {
    if (connection !== except) connection.ws.send(data)
  }
}

// An object someone else has selected is locked: only one person edits it at a time.
function lockedByOther(room: Set<Connection>, objectId: string, self: Connection) {
  return [...room].some(connection => connection !== self && connection.peer.selectedId === objectId)
}

// Who has this board open right now, for the green ring in the overview.
export function onlineUserIds(boardId: string) {
  return new Set([...(rooms.get(boardId) ?? [])].map(connection => connection.peer.user.id))
}

// The handlers for one WebSocket connection to one board.
export function liveBoard(boardId: string, user: Member) {
  let self: Connection

  return {
    // The newcomer learns who is already here; everyone else learns who came.
    onOpen(_event: Event, ws: WSContext) {
      const room = rooms.get(boardId) ?? new Set()
      rooms.set(boardId, room)
      const taken = [...room].map(connection => connection.peer.color)
      const color = COLORS.find(color => !taken.includes(color)) ?? COLORS[room.size % COLORS.length]!
      self = { ws, peer: { id: crypto.randomUUID(), user, color } }
      ws.send(JSON.stringify({ type: 'welcome', peers: [...room].map(connection => connection.peer) }))
      broadcast(room, { type: 'join', peer: self.peer })
      room.add(self)
    },

    onMessage(event: MessageEvent) {
      const room = rooms.get(boardId)!
      const message = parseJson(event.data)
      if (message?.type === 'presence') {
        const presence = parsePresence(message)
        if (presence.selectedId && lockedByOther(room, presence.selectedId, self)) delete presence.selectedId
        if (Object.keys(presence).length === 0) return
        Object.assign(self.peer, presence)
        broadcast(room, { type: 'presence', id: self.peer.id, ...presence }, self)
        return
      }
      const command = parseCommand(message)
      if (!command) return
      if (command.type !== 'add' && lockedByOther(room, command.id, self)) return
      // Everyone else in the room gets it right away; the sender already has it.
      broadcast(room, command, self)
      saveCommand(boardId, command)
    },

    onClose() {
      const room = rooms.get(boardId)!
      room.delete(self)
      if (room.size === 0) rooms.delete(boardId)
      else broadcast(room, { type: 'leave', id: self.peer.id })
    },
  }
}
