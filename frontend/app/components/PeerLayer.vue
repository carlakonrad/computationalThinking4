<script setup lang="ts">
import type { BoardObject } from '~/types/canvas-object'
import type { Peer } from '~/types/live'
import { MousePointer2 as PointerIcon } from '@lucide/vue'

// What the others do, drawn on the canvas: their selection frames and their cursors with names.
// It lies inside the canvas, so it uses canvas coordinates like the objects.
const props = defineProps<{ objects: readonly BoardObject[]; peers: readonly Peer[]; scale: number }>()

function selectedObject(peer: Peer) {
  return props.objects.find(object => object.id === peer.selectedId)
}
</script>

<template>
  <template v-for="peer in peers" :key="peer.id">
    <!-- Lies on top of the object and swallows clicks: what someone else selected is locked. -->
    <div
      v-if="selectedObject(peer)"
      class="absolute cursor-not-allowed"
      :style="{
        left: `${selectedObject(peer)!.x}px`,
        top: `${selectedObject(peer)!.y}px`,
        width: `${selectedObject(peer)!.width}px`,
        height: `${selectedObject(peer)!.height}px`,
        outline: `${2 / scale}px solid ${peer.color}`,
      }"
      :title="`${peer.user.name} bearbeitet das gerade`"
      @pointerdown.stop
      @dblclick.stop
    />
    <!-- Scaled back, so cursor and name keep their size at every zoom level. -->
    <div
      v-if="peer.cursor"
      class="pointer-events-none absolute origin-top-left"
      :style="{ left: `${peer.cursor.x}px`, top: `${peer.cursor.y}px`, transform: `scale(${1 / scale})` }"
    >
      <PointerIcon class="size-5" :style="{ color: peer.color, fill: peer.color }" />
      <span class="ml-4 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium text-white" :style="{ backgroundColor: peer.color }">
        {{ peer.user.name }}
      </span>
    </div>
  </template>
</template>
