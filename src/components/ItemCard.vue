<script setup lang="ts">
import { initials } from "./initials";

defineProps<{ items: any[]; moveButton?: boolean; noAction?: boolean; emptyText?: string }>();
defineEmits(["delete", "edit", "move-to-selected", "move-to-done"]);
</script>

<template>
    <p v-if="!items.length" class="roster__empty">{{ emptyText || "Nothing here yet." }}</p>

    <ul v-else class="roster">
        <li v-for="(item, i) in items" :key="`${item.name}-${i}`" class="roster__row">
            <img v-if="item.img" class="roster__avatar" :src="item.img" :alt="item.name" />
            <span v-else class="roster__avatar roster__avatar--initials">{{ initials(item.name) }}</span>

            <div class="roster__body">
                <p class="roster__name">{{ item.name }}</p>
                <div class="roster__meta">
                    <span class="roster__chip">{{ item.nickName }}</span>
                    <span v-if="item.selectedType" class="roster__type">
                        {{ item.selectedType.split("_").join(" ") }}
                    </span>
                </div>
            </div>

            <div v-if="!noAction" class="roster__actions">
                <button
                    v-if="moveButton"
                    class="roster__btn"
                    title="Move to selected"
                    @click="$emit('move-to-selected', { index: i, data: item })"
                >
                    &rarr;
                </button>
                <button
                    v-if="moveButton"
                    class="roster__btn"
                    title="Move to done"
                    @click="$emit('move-to-done', { index: i, data: item })"
                >
                    &check;
                </button>
                <button class="roster__btn" title="Edit" @click="$emit('edit', { index: i, data: item })">
                    &#9998;
                </button>
                <button
                    class="roster__btn roster__btn--danger"
                    title="Remove"
                    @click="$emit('delete', { index: i, data: item })"
                >
                    &times;
                </button>
            </div>
        </li>
    </ul>
</template>

<style scoped>
.roster {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
}

.roster__empty {
    margin: 22px 0;
    color: #b3a3ae;
    font-size: 13px;
    text-align: center;
}

.roster__row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    background: #fff;
    border-radius: 16px;
    box-shadow: 0 6px 18px -10px rgba(206, 106, 158, 0.5);
    transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.roster__row:hover {
    transform: translateY(-1px);
    box-shadow: 0 10px 24px -10px rgba(206, 106, 158, 0.65);
}

.roster__avatar {
    width: 40px;
    height: 40px;
    flex: none;
    object-fit: cover;
    border-radius: 12px;
    background: #fdf1f7;
}

.roster__avatar--initials {
    display: grid;
    place-items: center;
    background: linear-gradient(160deg, #ffd0e6, #ffa9d1);
    color: #fff;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.02em;
}

.roster__body {
    min-width: 0;
    flex: 1;
}

.roster__name {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    color: #2b2430;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.roster__meta {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 3px;
    min-width: 0;
}

.roster__chip {
    flex: 0 1 auto;
    max-width: 62%;
    padding: 1px 8px;
    border-radius: 999px;
    background: #ffe9f3;
    color: #f5147f;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.roster__type {
    flex: 1 1 auto;
    min-width: 0;
    color: #b3a3ae;
    font-size: 10px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

/* Overlaid rather than inline so hidden buttons don't squeeze the name and chips. */
.roster__actions {
    position: absolute;
    top: 50%;
    right: 10px;
    transform: translateY(-50%);
    display: flex;
    gap: 4px;
    padding-left: 22px;
    background: linear-gradient(90deg, rgba(255, 255, 255, 0), #fff 22px);
    border-radius: 10px;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s ease;
}

.roster__row:hover .roster__actions,
.roster__row:focus-within .roster__actions {
    opacity: 1;
    pointer-events: auto;
}

.roster__btn {
    width: 26px;
    height: 26px;
    display: grid;
    place-items: center;
    padding: 0;
    border: none;
    border-radius: 9px;
    background: #fdf1f7;
    color: #c98cb0;
    font-size: 13px;
    line-height: 1;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
}

.roster__btn:hover {
    background: #ffe0ef;
    color: #f5147f;
}

.roster__btn--danger:hover {
    background: #ffe0e6;
    color: #e5326b;
}
</style>
