import type { Peer, Presence, PresenceMessage } from '~/types/live'

// Who else has this board open: their cursor, their selection and what they see.
// Like the objects, this state only changes through the functions below.
export function usePresence() {
  const live = useLive()
  const peers = useState<Peer[]>('peers', () => [])
  // The peer whose visible area this user follows, if any.
  const followingId = useState<string | null>('followingId', () => null)

  function receive(message: PresenceMessage) {
    if (message.type === 'welcome') {
      peers.value = message.peers
      followingId.value = null
    }
    if (message.type === 'join') peers.value = [...peers.value, message.peer]
    if (message.type === 'leave') {
      peers.value = peers.value.filter(peer => peer.id !== message.id)
      if (followingId.value === message.id) followingId.value = null
    }
    if (message.type === 'presence') {
      const { type: _type, id, ...presence } = message
      peers.value = peers.value.map(peer => (peer.id === id ? { ...peer, ...presence } : peer))
    }
  }

  // Tells the others what changed about this user.
  function share(presence: Presence) {
    live.send({ type: 'presence', ...presence })
  }

  // Someone else has this object selected, so it is locked for this user.
  function lockedBy(objectId: string) {
    return peers.value.find(peer => peer.selectedId === objectId)
  }

  function follow(peerId: string | null) {
    followingId.value = peerId
  }

  return { peers: readonly(peers), followingId: readonly(followingId), receive, share, lockedBy, follow }
}
