<script setup lang="ts">
import type { Member } from '~/types/board'

// Profile picture, or the first letter of the name if there is none.
defineProps<{ user: Member }>()
</script>

<template>
  <img v-if="user.avatarUrl" referrerpolicy="no-referrer" :src="user.avatarUrl" :alt="user.name" class="size-8 rounded-full">
  <span v-else class="flex size-8 items-center justify-center rounded-full bg-muted text-sm font-medium">{{ user.name[0] }}</span>
</template>
