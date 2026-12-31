<script lang="ts" setup>
import { computed } from "vue";
import { layoutBoard } from "../lib/board";

const props = defineProps<{ text: string; reveal?: boolean }>();

const board = computed(() => layoutBoard(props.text));

// Letters turn over one after another; empty tiles don't take a turn.
const tiles = computed(() => {
    let order = 0;
    return board.value.tiles.map((char) => ({ char, order: char ? order++ : 0 }));
});
</script>

<template>
    <div class="board" role="img" :aria-label="text">
        <div
            :key="`${text}-${reveal}`"
            class="board__grid"
            :class="{ 'board__grid--reveal': reveal }"
            :style="{ '--cols': board.cols, '--rows': board.rows }"
        >
            <span
                v-for="(tile, i) in tiles"
                :key="i"
                class="tile"
                :class="{ 'tile--letter': tile.char }"
                :style="tile.char ? { '--order': tile.order } : undefined"
            >
                <b v-if="tile.char">{{ tile.char }}</b>
            </span>
        </div>
    </div>
</template>

<style scoped>
.board {
    width: min(100%, 540px, 62vh);
    aspect-ratio: 3.4;
    padding: 7px;
    border-radius: 12px;
    background: var(--gold);
    box-shadow: 0 18px 40px -16px rgba(0, 0, 0, 0.7);
    container-type: inline-size;
}

.board__grid {
    display: grid;
    grid-template-columns: repeat(var(--cols), 1fr);
    grid-template-rows: repeat(var(--rows), 1fr);
    gap: 2px;
    width: 100%;
    height: 100%;
    padding: 4px;
    border-radius: 6px;
    background: #071026;
}

.tile {
    display: grid;
    place-items: center;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    border-radius: 2px;
    background: #0e5a63;
}

.tile--letter {
    background: #fff;
}

.tile b {
    color: #12102b;
    font-family: var(--font-display);
    font-size: calc(92cqw / var(--cols));
    font-weight: 700;
    line-height: 1;
}

.board__grid--reveal .tile--letter {
    animation: tile-turn 0.5s calc(var(--order) * 75ms) both;
}

.board__grid--reveal .tile b {
    animation: letter-in 0.5s calc(var(--order) * 75ms) both;
}

/* Lights up blue first, then turns to show its letter. */
@keyframes tile-turn {
    0% {
        background: #4aa8ff;
        transform: none;
    }
    50% {
        background: #4aa8ff;
        transform: scaleX(0.08);
    }
    51%,
    100% {
        background: #fff;
    }
    100% {
        transform: none;
    }
}

@keyframes letter-in {
    0%,
    50% {
        opacity: 0;
    }
    51%,
    100% {
        opacity: 1;
    }
}
</style>
