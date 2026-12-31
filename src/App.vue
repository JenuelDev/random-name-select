<script lang="ts" setup>
import { Storage } from "storage-container-js";
import { computed, onBeforeUnmount, onMounted, ref, toRaw } from "vue";
import confetti from "canvas-confetti";
import {
    CheckCheck,
    LoaderPinwheel,
    Plus,
    RotateCcw,
    Shuffle,
    Trash2,
    Trophy,
    UserRoundPen,
    Volume2,
    VolumeX
} from "@lucide/vue";

import ItemDialog from "./components/AddNewItems.vue";
import ItemAvatar from "./components/ItemAvatar.vue";
import ItemCard from "./components/ItemCard.vue";
import LetterBoard from "./components/LetterBoard.vue";
import SpinWheel from "./components/SpinWheel.vue";
import WinSound from "./assets/soundeffects/piglevelwin.mp3";
import type { Item, ItemRef, ListKey } from "./lib/types";
import { PALETTE, wedgeColor } from "./lib/wheel";

type Lists = Record<ListKey, Item[]>;

const storageKeys: Record<ListKey, string> = {
    wheel: "random-selector-items",
    selected: "item-selected-items",
    done: "item-done-selected-items"
};
const mutedStorageKey = "wheel-muted";
const TOAST_MS = 7000;

const lists = ref<Lists>({ wheel: [], selected: [], done: [] });
const items = computed(() => lists.value.wheel);

const dialogRef = ref<null | { open: (item: ItemRef | null, name?: string) => void }>(null);
const wheelRef = ref<null | { spin: () => void }>(null);

const isSpinning = ref(false);
const winner = ref<null | ItemRef>(null);
const activeTab = ref<ListKey>("wheel");
const editingList = ref<ListKey>("wheel");
const draft = ref("");
const muted = ref(false);
const toast = ref<null | { message: string; before: Lists }>(null);

const tabs = [
    { key: "wheel" as ListKey, label: "Wheel", icon: LoaderPinwheel, empty: "No names yet. Add at least two to spin." },
    { key: "selected" as ListKey, label: "Selected", icon: Trophy, empty: "Winners you move off the wheel show up here." },
    { key: "done" as ListKey, label: "Done", icon: CheckCheck, empty: "Names you have finished with show up here." }
];
const currentTab = computed(() => tabs.find((tab) => tab.key === activeTab.value)!);

const boardText = computed(() => {
    if (winner.value) return winner.value.data.name;
    if (isSpinning.value) return "Good luck";
    return items.value.length < 2 ? "Add some names" : "Spin the wheel";
});

/* ---------- list changes ---------- */

let toastTimer = 0;

function hideToast() {
    clearTimeout(toastTimer);
    toast.value = null;
}

function save() {
    for (const key of Object.keys(storageKeys) as ListKey[]) Storage.set(storageKeys[key], lists.value[key]);
}

/** Every list change goes through here, so each one is saved and, when it has a message, can be undone. */
function change(mutate: (l: Lists) => void, message?: string) {
    if (isSpinning.value) return;
    const { wheel, selected, done } = lists.value;
    const before: Lists = { wheel: [...wheel], selected: [...selected], done: [...done] };

    mutate(lists.value);
    save();

    // Drop the result if the winning wedge is no longer where it was.
    if (winner.value && toRaw(items.value[winner.value.index]) !== toRaw(winner.value.data)) clearWinner();

    hideToast();
    if (message) {
        toast.value = { message, before };
        toastTimer = window.setTimeout(hideToast, TOAST_MS);
    }
}

function undo() {
    const before = toast.value?.before;
    if (before) change((l) => Object.assign(l, before));
}

function move(from: ListKey, to: ListKey, { index, data }: ItemRef) {
    const where = to === "wheel" ? "is back on the wheel" : `moved to ${to === "done" ? "Done" : "Selected"}`;
    change((l) => {
        const [item] = l[from].splice(index, 1);
        if (to === "wheel") l.wheel.push(item);
        else l[to].unshift(item);
    }, `${data.name} ${where}`);
}

function addNames(names: string[]) {
    const added = names
        .map((name) => name.trim())
        .filter(Boolean)
        .map((name): Item => ({ name, nickName: null, img: null, selectedType: null }));
    if (!added.length) return;
    change((l) => l.wheel.push(...added), added.length > 1 ? `Added ${added.length} names` : undefined);
}

function submitDraft() {
    addNames(draft.value.split(","));
    draft.value = "";
}

// A text input would flatten a pasted column into one line, so split it before that happens.
function onPaste(e: ClipboardEvent) {
    const text = e.clipboardData?.getData("text") || "";
    if (!/[\r\n]/.test(text.trim())) return;
    e.preventDefault();
    addNames(text.split(/[\r\n]+/));
}

function openDetails() {
    dialogRef.value?.open(null, draft.value.trim());
}

function addDetailed(item: Item) {
    draft.value = "";
    change((l) => l.wheel.push(item));
}

function edit(item: ItemRef) {
    editingList.value = activeTab.value;
    dialogRef.value?.open(item);
}

function updateItem({ index, data }: ItemRef) {
    change((l) => (l[editingList.value][index] = data));
}

function remove({ index, data }: ItemRef) {
    change((l) => l.wheel.splice(index, 1), `${data.name} removed`);
}

function removeAll() {
    change((l) => (l.wheel = []), "All names removed from the wheel");
}

function shuffle() {
    change((l) => {
        const names = [...l.wheel];
        for (let i = names.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [names[i], names[j]] = [names[j], names[i]];
        }
        l.wheel = names;
    });
    clearWinner();
}

function finishSelected() {
    change((l) => {
        l.done = [...l.done, ...l.selected];
        l.selected = [];
    }, "Selected names moved to Done");
}

function returnAll() {
    change((l) => {
        l.wheel = [...l.wheel, ...l.selected, ...l.done];
        l.selected = [];
        l.done = [];
    }, "Everyone is back on the wheel");
    activeTab.value = "wheel";
}

/* ---------- spinning ---------- */

let confettiTimers: number[] = [];
let winAudio: HTMLAudioElement | null = null;

function stopCelebrating() {
    confettiTimers.forEach(clearTimeout);
    confettiTimers = [];
    winAudio?.pause();
}

function celebrate() {
    const colors = PALETTE.map((color) => color.fill);
    const shoot = () => {
        const shared = { colors, particleCount: 45, spread: 65, startVelocity: 55, disableForReducedMotion: true };
        confetti({ ...shared, angle: 60, origin: { x: 0, y: 0.8 } });
        confetti({ ...shared, angle: 120, origin: { x: 1, y: 0.8 } });
    };
    confettiTimers = [0, 450, 900, 1500].map((delay) => window.setTimeout(shoot, delay));

    if (muted.value) return;
    winAudio = new Audio(WinSound);
    winAudio.play().catch(() => {});
}

function clearWinner() {
    winner.value = null;
    stopCelebrating();
}

function onSpinStart() {
    clearWinner();
    hideToast();
    isSpinning.value = true;
}

function onSpinFinish(index: number) {
    isSpinning.value = false;
    winner.value = { index, data: items.value[index] };
    celebrate();
}

function toggleMuted() {
    muted.value = !muted.value;
    if (muted.value) winAudio?.pause();
    Storage.set(mutedStorageKey, muted.value);
}

// Space spins from anywhere, but never replaces a winner nobody has dealt with yet.
function onKeydown(e: KeyboardEvent) {
    if (e.code !== "Space" || e.repeat || winner.value) return;
    if ((e.target as HTMLElement).closest("input, select, button, dialog")) return;
    e.preventDefault();
    wheelRef.value?.spin();
}

onMounted(() => {
    for (const key of Object.keys(storageKeys) as ListKey[]) lists.value[key] = Storage.get(storageKeys[key]) || [];
    muted.value = !!Storage.get(mutedStorageKey);
    window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
    window.removeEventListener("keydown", onKeydown);
    hideToast();
    stopCelebrating();
});
</script>

<template>
    <div class="app">
        <ItemDialog ref="dialogRef" @add="addDetailed" @update="updateItem" />

        <header class="topbar">
            <img class="topbar__mark" src="/wheel.svg" alt="" />
            <h1>Wheel of Fortune</h1>
            <button
                class="icon-btn"
                type="button"
                :title="muted ? 'Turn sound on' : 'Turn sound off'"
                :aria-label="muted ? 'Turn sound on' : 'Turn sound off'"
                @click="toggleMuted"
            >
                <component :is="muted ? VolumeX : Volume2" :size="22" />
            </button>
        </header>

        <main class="stage">
            <section class="show" aria-label="Wheel">
                <LetterBoard :text="boardText" :reveal="!!winner" />

                <div class="result">
                    <template v-if="winner">
                        <ItemAvatar
                            class="result__photo"
                            :name="winner.data.name"
                            :img="winner.data.img"
                            :color="wedgeColor(winner.index, items.length)"
                        />
                        <span v-if="winner.data.nickName" class="result__nick">{{ winner.data.nickName }}</span>
                        <button class="btn btn--gold" type="button" @click="move('wheel', 'selected', winner!)">
                            <Trophy :size="18" /> Move to Selected
                        </button>
                        <button class="btn btn--quiet" type="button" @click="clearWinner">Keep on wheel</button>
                    </template>
                    <p v-else-if="!isSpinning && items.length >= 2" class="result__hint">
                        Press <kbd>Space</kbd> or the red button
                    </p>
                </div>

                <SpinWheel
                    ref="wheelRef"
                    :items="items"
                    :winner-index="winner ? winner.index : null"
                    :muted="muted"
                    @start="onSpinStart"
                    @finish="onSpinFinish"
                />
                <p class="sr-only" aria-live="assertive">{{ winner ? `The winner is ${winner.data.name}` : "" }}</p>
            </section>

            <aside class="rail" aria-label="Names">
                <nav class="tabs">
                    <button
                        v-for="tab in tabs"
                        :key="tab.key"
                        type="button"
                        :class="{ 'is-active': activeTab === tab.key }"
                        :aria-pressed="activeTab === tab.key"
                        @click="activeTab = tab.key"
                    >
                        <component :is="tab.icon" :size="17" />
                        {{ tab.label }}
                        <span class="tabs__count">{{ lists[tab.key].length }}</span>
                    </button>
                </nav>

                <!-- Locked mid-spin: changing the names then would change who the wheel lands on. -->
                <fieldset class="rail__body" :disabled="isSpinning">
                    <form v-if="activeTab === 'wheel'" class="quick" @submit.prevent="submitDraft">
                        <input
                            v-model="draft"
                            class="input"
                            aria-label="Name to add"
                            placeholder="Type a name or paste a list"
                            autocomplete="off"
                            @paste="onPaste"
                        />
                        <button class="btn btn--gold quick__add" type="submit" title="Add" aria-label="Add name">
                            <Plus :size="20" />
                        </button>
                        <button
                            class="icon-btn"
                            type="button"
                            title="Add with nickname and photo"
                            aria-label="Add with nickname and photo"
                            @click="openDetails"
                        >
                            <UserRoundPen :size="20" />
                        </button>
                    </form>

                    <div class="rail__list">
                        <ItemCard
                            :items="lists[activeTab]"
                            :list="activeTab"
                            :empty-text="currentTab.empty"
                            @select="(item) => move(activeTab, 'selected', item)"
                            @done="(item) => move(activeTab, 'done', item)"
                            @return="(item) => move(activeTab, 'wheel', item)"
                            @edit="edit"
                            @remove="remove"
                        />
                    </div>

                    <footer v-if="lists[activeTab].length" class="rail__foot">
                        <template v-if="activeTab === 'wheel'">
                            <button class="btn btn--quiet" type="button" :disabled="items.length < 2" @click="shuffle">
                                <Shuffle :size="17" /> Shuffle
                            </button>
                            <button class="btn btn--quiet" type="button" @click="removeAll">
                                <Trash2 :size="17" /> Remove all
                            </button>
                        </template>
                        <button v-else-if="activeTab === 'selected'" class="btn btn--quiet" type="button" @click="finishSelected">
                            <CheckCheck :size="17" /> Move all to Done
                        </button>
                        <button v-else class="btn btn--quiet" type="button" @click="returnAll">
                            <RotateCcw :size="17" /> Put everyone back on the wheel
                        </button>
                    </footer>
                </fieldset>
            </aside>
        </main>

        <div class="toast-area" role="status">
            <div v-if="toast" class="toast">
                <span>{{ toast.message }}</span>
                <button type="button" @click="undo">Undo</button>
            </div>
        </div>
    </div>
</template>

<style scoped>
.app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    min-height: 680px;
    padding: 14px clamp(16px, 2.5vw, 36px) 20px;
    /* The rotating disc's square corners would otherwise add a scrollbar mid-spin. */
    overflow: clip;
    background: radial-gradient(ellipse 62% 78% at 36% 58%, #2c3fae 0%, var(--stage) 45%, var(--stage-deep) 100%);
}

.topbar {
    display: flex;
    align-items: center;
    gap: 12px;
}

.topbar__mark {
    width: 40px;
    height: 40px;
}

.topbar h1 {
    flex: 1;
    margin: 0;
    font-family: var(--font-display);
    font-size: 28px;
    font-weight: 700;
    line-height: 1;
}

.stage {
    display: flex;
    flex: 1;
    gap: clamp(20px, 3vw, 48px);
    min-height: 0;
    padding-top: 10px;
}

.show {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    min-width: 0;
}

/* Fixed height, so showing a winner never nudges the wheel. */
.result {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    width: 100%;
    height: 68px;
    margin-bottom: 6px;
}

.result__photo {
    width: 46px;
    height: 46px;
    border: 2px solid #fff;
}

.result__nick {
    max-width: 200px;
    margin-right: 8px;
    overflow: hidden;
    font-size: 17px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.result__hint {
    margin: 0;
    color: #cdd4f8;
    font-size: 15px;
}

.result__hint kbd {
    padding: 2px 8px;
    border: 1px solid #6b7ad0;
    border-radius: 6px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
}

/* ---------- names ---------- */

.rail {
    display: flex;
    flex: none;
    flex-direction: column;
    width: 360px;
    min-height: 0;
    overflow: hidden;
    border-radius: 16px;
    background: var(--panel);
}

.tabs {
    display: flex;
    border-bottom: 1px solid var(--line);
}

.tabs button {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 50px;
    padding: 0 4px;
    border: 0;
    background: transparent;
    color: var(--muted);
    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
}

.tabs button:hover {
    color: var(--ink);
}

.tabs button:focus-visible {
    outline-offset: -4px;
}

.tabs .is-active {
    color: var(--gold);
    box-shadow: inset 0 -3px 0 var(--gold);
}

.tabs__count {
    font-variant-numeric: tabular-nums;
    font-weight: 500;
    opacity: 0.85;
}

.rail__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    transition: opacity 0.2s ease;
}

.rail__body:disabled {
    opacity: 0.55;
}

.quick {
    display: flex;
    gap: 6px;
    padding: 14px 14px 6px;
}

.quick__add {
    width: 42px;
    min-height: 42px;
    padding: 0;
    flex: none;
}

.rail__list {
    flex: 1;
    min-height: 0;
    padding: 8px;
    overflow-y: auto;
}

.rail__foot {
    display: flex;
    gap: 8px;
    padding: 12px 14px 14px;
    border-top: 1px solid var(--line);
}

.rail__foot .btn {
    flex: 1;
}

/* ---------- toast ---------- */

.toast-area {
    position: fixed;
    bottom: 24px;
    left: 50%;
    z-index: 20;
    width: max-content;
    max-width: calc(100vw - 32px);
    transform: translateX(-50%);
}

.toast {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 6px 8px 6px 18px;
    border-radius: 12px;
    background: #fff;
    color: #1a1033;
    font-size: 15px;
    font-weight: 500;
    box-shadow: 0 16px 40px -8px rgba(0, 0, 0, 0.6);
}

.toast span {
    overflow: hidden;
    text-overflow: ellipsis;
}

.toast button {
    min-height: 36px;
    padding: 0 12px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: #1450b8;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
}

.toast button:hover {
    background: #e6edfb;
}

.sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: 0;
    overflow: hidden;
    clip-path: inset(50%);
}

@media (max-width: 980px) {
    .app {
        height: auto;
        min-height: 100vh;
        background: radial-gradient(ellipse 120% 460px at 50% 320px, #2c3fae 0%, var(--stage) 50%, var(--stage-deep) 100%);
    }

    .stage {
        flex-direction: column;
        align-items: center;
        gap: 28px;
    }

    .show {
        flex: none;
        width: 100%;
    }

    .rail {
        width: 100%;
        max-width: 560px;
    }

    .rail__list {
        overflow: visible;
    }
}

@media (max-width: 560px) {
    .result {
        gap: 8px;
    }

    .result__nick {
        display: none;
    }

    .result .btn {
        padding: 0 11px;
        font-size: 14px;
    }
}

@media (hover: none) {
    .result__hint kbd {
        border: 0;
        padding: 0;
    }
}
</style>
