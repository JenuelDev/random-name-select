<script lang="ts" setup>
import { ref, watch } from "vue";
import { initials } from "./initials";
import type { WedgeColor } from "../lib/wheel";

const props = defineProps<{ name: string; img?: string | null; color?: WedgeColor }>();

// Image URLs are pasted in by hand, so fall back to initials when one doesn't load.
const failed = ref(false);
watch(
    () => props.img,
    () => (failed.value = false)
);
</script>

<template>
    <img v-if="img && !failed" class="avatar" :src="img" alt="" @error="failed = true" />
    <span
        v-else
        class="avatar"
        aria-hidden="true"
        :style="color ? { background: color.fill, color: color.ink } : undefined"
    >
        {{ initials(name) }}
    </span>
</template>

<style scoped>
.avatar {
    display: grid;
    place-items: center;
    flex: none;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    object-fit: cover;
    background: var(--line);
    color: var(--ink);
    font-family: var(--font-display);
    font-size: 16px;
    font-weight: 700;
}
</style>
