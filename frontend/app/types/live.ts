import type { BoardObject, Rect, StyleChanges } from './canvas-object'
import type { Member } from './board'

export type ObjectChanges = Partial<Rect> & StyleChanges & { text?: string }

// A change to the objects on a board. The same command changes the own state
// and is sent to everyone else who has the board open.
export type Command =
  | { type: 'add'; object: BoardObject }
  | { type: 'update'; id: string; changes: ObjectChanges }
  | { type: 'remove'; id: string }

export interface Point { x: number; y: number }

// What the others see of one person: where the mouse is (in canvas coordinates), what is selected,
// and the visible area as its center in canvas coordinates, so others can follow it on any window size.
export interface Presence {
  cursor?: Point | null
  selectedId?: string | null
  view?: Point & { scale: number }
}

// Someone else who has this board open. The same person in two tabs is two peers.
export type Peer = Presence & { id: string; user: Member; color: string }

// What the backend tells about the others.
export type PresenceMessage =
  | { type: 'welcome'; peers: Peer[] }
  | { type: 'join'; peer: Peer }
  | { type: 'leave'; id: string }
  | ({ type: 'presence'; id: string } & Presence)

export type ServerMessage = Command | PresenceMessage
