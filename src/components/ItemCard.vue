<script setup lang="ts">
import { Check, Pencil, Trash2, Trophy, Undo2 } from "@lucide/vue";
import ItemAvatar from "./ItemAvatar.vue";
import type { Item, ItemRef, ListKey } from "../lib/types";
import { wedgeColor } from "../lib/wheel";

defineProps<{ items: Item[]; list: ListKey; emptyText: string }>();
defineEmits<{
    (e: "select", item: ItemRef): void;
    (e: "done", item: ItemRef): void;
    (e: "edit", item: ItemRef): void;
    (e: "remove", item: ItemRef): void;
    (e: "return", item: ItemRef): void;
}>();
</script>

<template>
    <p v-if="!items.length" class="roster__empty">{{ emptyText }}</p>

    <ul v-else class="roster">
        <li v-for="(item, i) in items" :key="`${item.name}-${i}`" class="roster__row">
            <ItemAvatar
                :name="item.name"
                :img="item.img"
                :color="list === 'wheel' ? wedgeColor(i, items.length) : undefined"
            />

            <div class="roster__body">
                <p class="roster__name" :title="item.name">{{ item.name }}</p>
                <p v-if="item.nickName || item.selectedType" class="roster__meta">
                    <span v-if="item.nickName">{{ item.nickName }}</span>
                    <span v-if="item.selectedType" class="roster__type">{{ item.selectedType.split("_").join(" ") }}</span>
                </p>
            </div>

            <div class="roster__actions">
                <button
                    v-if="list === 'wheel'"
                    type="button"
                    title="Move to Selected"
                    :aria-label="`Move ${item.name} to Selected`"
                    @click="$emit('select', { index: i, data: item })"
                >
                    <Trophy :size="16" />
                </button>
                <button
                    v-if="list !== 'done'"
                    type="button"
                    title="Move to Done"
                    :aria-label="`Move ${item.name} to Done`"
                    @click="$emit('done', { index: i, data: item })"
                >
                    <Check :size="16" />
                </button>
                <button
                    type="button"
                    title="Edit"
                    :aria-label="`Edit ${item.name}`"
                    @click="$emit('edit', { index: i, data: item })"
                >
                    <Pencil :size="16" />
                </button>
                <button
                    v-if="list === 'wheel'"
                    type="button"
                    class="is-danger"
                    title="Remove"
                    :aria-label="`Remove ${item.name}`"
                    @click="$emit('remove', { index: i, data: item })"
                >
                    <Trash2 :size="16" />
                </button>
                <button
                    v-else
                    type="button"
                    title="Return to wheel"
                    :aria-label="`Return ${item.name} to the wheel`"
                    @click="$emit('return', { index: i, data: item })"
                >
                    <Undo2 :size="16" />
                </button>
            </div>
        </li>
    </ul>
</template>

<style scoped>
.roster {
    margin: 0;
    padding: 0;
    list-style: none;
}

.roster__empty {
    margin: 32px 12px;
    color: var(--muted);
    font-size: 14px;
    text-align: center;
}

.roster__row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 54px;
    padding: 8px;
    border-radius: 10px;
}

.roster__row:hover,
.roster__row:focus-within {
    background: var(--panel-raised);
}

.roster__body {
    flex: 1;
    min-width: 0;
}

.roster__name,
.roster__meta {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.roster__name {
    color: var(--ink);
    font-size: 15px;
    font-weight: 600;
    line-height: 1.3;
}

.roster__meta {
    color: var(--muted);
    font-size: 13px;
    line-height: 1.35;
}

.roster__type {
    text-transform: capitalize;
}

.roster__meta span + .roster__type::before {
    content: ", ";
}

.roster__actions {
    display: flex;
    gap: 2px;
}

.roster__actions button {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
}

.roster__actions button:hover {
    background: var(--line);
    color: #fff;
}

.roster__actions .is-danger:hover {
    background: var(--red);
}

/* With a mouse the actions sit over the row on hover, leaving the name its full width. Touch always shows them. */
@media (hover: hover) {
    .roster__actions {
        position: absolute;
        top: 50%;
        right: 8px;
        padding-left: 28px;
        background: linear-gradient(90deg, transparent, var(--panel-raised) 24px);
        opacity: 0;
        transform: translateY(-50%);
    }

    .roster__row:hover .roster__actions,
    .roster__row:focus-within .roster__actions {
        opacity: 1;
    }
}
</style>
