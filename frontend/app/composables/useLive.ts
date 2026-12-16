import type { Command, Presence, ServerMessage } from '~/types/live'

// One connection for the whole app: only one board is open at a time.
let socket: WebSocket | null = null

// The only place that knows about the WebSocket. The browser sends the login cookies
// along with the handshake, so the backend knows who connects.
export function useLive() {
  const { apiBase } = useRuntimeConfig().public

  // Resolves once the connection is open, so messages can be sent right away.
  function connect(boardId: string, onMessage: (message: ServerMessage) => void) {
    disconnect()
    const current = new WebSocket(`${apiBase.replace(/^http/, 'ws')}/boards/${boardId}/live`)
    current.onmessage = event => onMessage(JSON.parse(event.data))
    socket = current
    return new Promise<void>((resolve, reject) => {
      current.onopen = () => resolve()
      current.onerror = () => reject(new Error('Live connection failed'))
    })
  }

  function send(message: Command | ({ type: 'presence' } & Presence)) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
  }

  function disconnect() {
    socket?.close()
    socket = null
  }

  return { connect, send, disconnect }
}
