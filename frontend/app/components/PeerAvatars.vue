<script setup lang="ts">
// Who has the board open, top right. A click on someone follows what they see; another click stops.
const { peers, followingId, follow } = usePresence()
const { user } = useAuth()
</script>

<template>
  <div class="fixed right-6 top-6 flex items-center gap-3 rounded-2xl border bg-white px-3 py-2 shadow-lg">
    <button
      v-for="peer in peers"
      :key="peer.id"
      class="rounded-full transition-transform"
      :class="peer.id === followingId ? 'scale-110' : ''"
      :style="{ outline: `${peer.id === followingId ? 3 : 2}px solid ${peer.color}`, outlineOffset: '2px' }"
      :title="peer.id === followingId ? `${peer.user.name} nicht mehr folgen` : `${peer.user.name} folgen`"
      @click="follow(peer.id === followingId ? null : peer.id)"
    >
      <UserAvatar :user="peer.user" />
    </button>
    <span v-if="peers.length" class="h-6 w-px bg-border" />
    <UserAvatar v-if="user" :user="user" />
    <span class="text-sm text-muted-foreground">Du</span>
  </div>
</template>
