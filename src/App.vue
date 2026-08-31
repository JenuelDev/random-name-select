<script lang="ts" setup>
import Swal from "sweetalert2";
import { Storage } from "storage-container-js";
import { computed, onMounted, ref } from "vue";
import confetti from "canvas-confetti";

import AddItem from "./components/AddNewItems.vue";
import ItemCard from "./components/ItemCard.vue";
import SpinWheel from "./components/SpinWheel.vue";
import RainParticles from "./components/RainParticles.vue";
import WinSound from "./assets/soundeffects/piglevelwin.mp3";
import { initials } from "./components/initials";

type ItemInterface = { name: string; nickName: string; img: string; selectedType: string };
type Tab = "wheel" | "selected" | "done";

const itemStorageKey = "random-selector-items";
const itemsSelectedStorageKey = "item-selected-items";
const itemDoneSelectedStorageKey = "item-done-selected-items";

const items = ref<Array<ItemInterface>>([]);
const selectedItems = ref<Array<ItemInterface>>([]);
const doneSelectedItems = ref<Array<ItemInterface>>([]);

const addingItemComponentRef = ref<null | { toggleEdit: Function }>(null);
const wheelRef = ref<null | { spin: Function; reset: Function }>(null);

const isSpinning = ref(false);
const isInSelectedItems = ref(false);
const winner = ref<null | { index: number; data: ItemInterface }>(null);
const activeTab = ref<Tab>("wheel");

const tabs = computed(() => [
    { key: "wheel" as Tab, label: "Wheel", count: items.value.length },
    { key: "selected" as Tab, label: "Selected", count: selectedItems.value.length },
    { key: "done" as Tab, label: "Done", count: doneSelectedItems.value.length }
]);

function saveToStorage() {
    Storage.set(itemsSelectedStorageKey, selectedItems.value);
    Storage.set(itemStorageKey, items.value);
    Storage.set(itemDoneSelectedStorageKey, doneSelectedItems.value);
}

function startBomb() {
    const defaults = {
        spread: 360,
        ticks: 50,
        gravity: 0,
        decay: 0.94,
        startVelocity: 30,
        colors: ["#f5147f", "#ff4fa8", "#ffc2de", "#FFE400", "#FFFFFF"]
    };

    function shoot() {
        confetti({ ...defaults, particleCount: 40, scalar: 1.2, shapes: ["star"] });
        confetti({ ...defaults, particleCount: 10, scalar: 0.75, shapes: ["circle"] });
    }

    for (let delay = 0; delay <= 3500; delay += 500) setTimeout(shoot, delay);
}

function onSpinStart() {
    isSpinning.value = true;
    winner.value = null;
}

function onSpinFinish(index: number) {
    isSpinning.value = false;
    winner.value = { index, data: items.value[index] };

    startBomb();
    const winSound = new Audio(WinSound);
    winSound.play().catch(() => {});
}

function dismissWinner() {
    winner.value = null;
    wheelRef.value?.reset();
}

function collectWinner() {
    if (!winner.value) return;
    selectedItems.value.unshift(winner.value.data);
    items.value.splice(winner.value.index, 1);
    saveToStorage();
    dismissWinner();
}

function addItem(item: any) {
    items.value.push(item);
    Storage.set(itemStorageKey, items.value);
}

function edit(item: any, isInSelected = false) {
    isInSelectedItems.value = isInSelected;
    addingItemComponentRef.value?.toggleEdit(item);
}

function del(item: { index: number; data: ItemInterface }) {
    Swal.fire({
        title: "Remove this name?",
        html: `<b>${item.data.name}</b> will be taken out of the wheel.`,
        showConfirmButton: true,
        showCancelButton: true,
        confirmButtonText: "Yes, remove"
    }).then((con) => {
        if (!con.isConfirmed) return;
        items.value.splice(item.index, 1);
        saveToStorage();
        dismissWinner();
    });
}

function updateItem(item: any) {
    if (!isInSelectedItems.value) items.value[item.index] = item.data;
    else selectedItems.value[item.index] = item.data;
    saveToStorage();
}

function removeFromSelected(item: any) {
    items.value.push(item.data);
    selectedItems.value.splice(item.index, 1);
    saveToStorage();
}

function moveToSelected(data: { index: number; data: any }) {
    items.value.splice(data.index, 1);
    selectedItems.value.unshift(data.data);
    saveToStorage();
    dismissWinner();
}

function moveToDone(data: { index: number; data: any }) {
    items.value.splice(data.index, 1);
    doneSelectedItems.value.unshift(data.data);
    saveToStorage();
    dismissWinner();
}

function removeFromDoneSelected(item: any) {
    items.value.push(item.data);
    doneSelectedItems.value.splice(item.index, 1);
    saveToStorage();
}

function clickFinished() {
    doneSelectedItems.value = [...doneSelectedItems.value, ...selectedItems.value];
    selectedItems.value = [];
    saveToStorage();
}

function reset() {
    items.value = [...items.value, ...selectedItems.value, ...doneSelectedItems.value];
    selectedItems.value = [];
    doneSelectedItems.value = [];
    saveToStorage();
    dismissWinner();
}

onMounted(() => {
    const selectorItems = Storage.get(itemStorageKey);
    if (selectorItems) items.value = selectorItems;

    const selectedItemsSaved = Storage.get(itemsSelectedStorageKey);
    if (selectedItemsSaved) selectedItems.value = selectedItemsSaved;

    const doneSelectedItemsSaved = Storage.get(itemDoneSelectedStorageKey);
    if (doneSelectedItemsSaved) doneSelectedItems.value = doneSelectedItemsSaved;
});
</script>

<template>
    <div class="app">
        <div class="app__glow app__glow--left" />
        <div class="app__glow app__glow--right" />
        <svg class="app__peaks" viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true">
            <polygon points="0,320 210,120 420,320" fill="#f9d9e8" />
            <polygon points="330,320 560,60 790,320" fill="#fce6f0" />
            <polygon points="700,320 950,150 1200,320" fill="#f7d2e4" />
            <polygon points="1080,320 1300,90 1440,320" fill="#fce6f0" />
        </svg>

        <RainParticles v-if="winner" class="app__rain" />
        <AddItem ref="addingItemComponentRef" @add="addItem" @update="updateItem" />

        <header class="topbar">
            <div class="brand">
                <span class="brand__mark">?</span>
                <div>
                    <h1 class="brand__title">Random Picker</h1>
                    <p class="brand__sub">Spin the wheel, pick a name</p>
                </div>
            </div>

            <div class="topbar__right">
                <span class="pill">
                    <i class="pill__dot" />
                    {{ items.length }} {{ items.length === 1 ? "NAME" : "NAMES" }}
                </span>
                <button class="btn btn--ghost" @click="edit(null, false)">+ Add name</button>
            </div>
        </header>

        <main class="stage">
            <section class="stage__wheel">
                <div class="reveal" :class="{ 'reveal--won': winner }">
                    <div class="reveal__disc">
                        <img v-if="winner && winner.data.img" :src="winner.data.img" :alt="winner.data.name" />
                        <span v-else-if="winner" class="reveal__initials">{{ initials(winner.data.name) }}</span>
                        <span v-else>?</span>
                    </div>

                    <div v-if="winner" class="reveal__info">
                        <p class="reveal__name">{{ winner.data.name }}</p>
                        <p class="reveal__nick">the <b>{{ winner.data.nickName }}</b></p>
                        <div class="reveal__actions">
                            <button class="btn btn--primary" @click="collectWinner">Move to Selected</button>
                            <button class="btn btn--link" @click="dismissWinner">Keep in wheel</button>
                        </div>
                    </div>
                    <p v-else class="reveal__idle">
                        {{
                            items.length < 2
                                ? "Add at least two names to start"
                                : isSpinning
                                ? "Picking someone…"
                                : "Who is it going to be?"
                        }}
                    </p>
                </div>

                <SpinWheel
                    ref="wheelRef"
                    :items="items"
                    :disabled="!!winner"
                    @start="onSpinStart"
                    @finish="onSpinFinish"
                />
            </section>

            <aside class="rail">
                <nav class="rail__tabs">
                    <button
                        v-for="tab in tabs"
                        :key="tab.key"
                        class="rail__tab"
                        :class="{ 'is-active': activeTab === tab.key }"
                        @click="activeTab = tab.key"
                    >
                        {{ tab.label }}
                        <span class="rail__count">{{ tab.count }}</span>
                    </button>
                </nav>

                <div class="rail__list">
                    <ItemCard
                        v-if="activeTab === 'wheel'"
                        :items="items"
                        :move-button="true"
                        empty-text="No names in the wheel yet."
                        @delete="del"
                        @edit="(item) => edit(item, false)"
                        @move-to-selected="moveToSelected"
                        @move-to-done="moveToDone"
                    />
                    <ItemCard
                        v-else-if="activeTab === 'selected'"
                        :items="selectedItems"
                        empty-text="Nobody has been picked yet."
                        @delete="removeFromSelected"
                        @edit="(item) => edit(item, true)"
                    />
                    <ItemCard
                        v-else
                        :items="doneSelectedItems"
                        empty-text="Nothing marked done yet."
                        @delete="removeFromDoneSelected"
                        @edit="(item) => edit(item, true)"
                    />
                </div>

                <footer v-if="activeTab === 'selected' && selectedItems.length >= 2" class="rail__foot">
                    <button class="btn btn--primary btn--block" @click="clickFinished">Move all to Done</button>
                </footer>
                <footer v-else-if="activeTab === 'done' && doneSelectedItems.length" class="rail__foot">
                    <button class="btn btn--ghost btn--block" @click="reset">Reset everything</button>
                </footer>
            </aside>
        </main>
    </div>
</template>

<style scoped>
.app {
    position: relative;
    display: flex;
    flex-direction: column;
    width: 100%;
    min-height: 100vh;
    padding: 22px clamp(16px, 3vw, 40px) 26px;
    overflow: hidden;
    background: linear-gradient(160deg, #fffdfe 0%, #fdf4f8 45%, #f8e9f1 100%);
}

.app__glow {
    position: absolute;
    z-index: 0;
    width: 520px;
    height: 520px;
    border-radius: 50%;
    filter: blur(90px);
    opacity: 0.5;
    pointer-events: none;
}

.app__glow--left {
    top: -180px;
    left: -140px;
    background: #ffd6e9;
}

.app__glow--right {
    right: -160px;
    bottom: -200px;
    background: #ffe2c9;
}

.app__peaks {
    position: absolute;
    left: 0;
    bottom: 0;
    z-index: 0;
    width: 100%;
    height: 34vh;
    opacity: 0.55;
    pointer-events: none;
}

.app__rain {
    z-index: 40;
    pointer-events: none;
}

/* ---------- top bar ---------- */

.topbar {
    position: relative;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
}

.brand {
    display: flex;
    align-items: center;
    gap: 12px;
}

.brand__mark {
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    border-radius: 14px;
    background: linear-gradient(160deg, #ff4fa8, #f5147f);
    color: #fff;
    font-size: 20px;
    font-weight: 700;
    box-shadow: 0 10px 22px -8px rgba(245, 20, 127, 0.7);
}

.brand__title {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    color: #2b2430;
    letter-spacing: -0.01em;
}

.brand__sub {
    margin: 1px 0 0;
    font-size: 12px;
    color: #b3a3ae;
}

.topbar__right {
    display: flex;
    align-items: center;
    gap: 10px;
}

.pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 8px 14px;
    border-radius: 999px;
    background: #fff;
    color: #2b2430;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.09em;
    box-shadow: 0 8px 20px -10px rgba(206, 106, 158, 0.7);
}

.pill__dot {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #f5147f;
}

/* ---------- stage ---------- */

.stage {
    position: relative;
    z-index: 10;
    display: flex;
    align-items: stretch;
    gap: clamp(20px, 3vw, 44px);
    flex: 1;
    min-height: 0;
    padding-top: 14px;
}

.stage__wheel {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 14px;
    min-width: 0;
}

/* ---------- winner reveal ---------- */

.reveal {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    /* Tall enough for the won state so revealing a winner never shifts the wheel. */
    min-height: 216px;
    text-align: center;
}

.reveal__disc {
    display: grid;
    place-items: center;
    width: 92px;
    height: 92px;
    overflow: hidden;
    border-radius: 50%;
    background: #fff;
    color: #dcc9d6;
    font-size: 40px;
    font-weight: 700;
    box-shadow: 0 14px 34px -14px rgba(206, 106, 158, 0.8);
}

.reveal__disc img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.reveal__initials {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    background: linear-gradient(160deg, #ff4fa8, #f5147f);
    color: #fff;
    font-size: 32px;
    letter-spacing: 0.02em;
}

.reveal--won .reveal__disc {
    animation: pop 0.45s cubic-bezier(0.2, 1.4, 0.4, 1);
    box-shadow: 0 14px 34px -10px rgba(245, 20, 127, 0.6), 0 0 0 5px #fff, 0 0 0 8px #ffd9ea;
}

@keyframes pop {
    0% {
        transform: scale(0.4);
        opacity: 0;
    }
    100% {
        transform: scale(1);
        opacity: 1;
    }
}

.reveal__idle {
    margin: 0;
    color: #b3a3ae;
    font-size: 13px;
}

.reveal__info {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
}

.reveal__name {
    margin: 0;
    font-size: 26px;
    font-weight: 700;
    color: #2b2430;
    letter-spacing: -0.02em;
}

.reveal__nick {
    margin: 0;
    color: #b3a3ae;
    font-size: 13px;
}

.reveal__nick b {
    color: #f5147f;
}

.reveal__actions {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 8px;
}

/* ---------- side rail ---------- */

.rail {
    display: flex;
    flex-direction: column;
    width: 330px;
    flex: none;
    min-height: 0;
    padding: 14px;
    border-radius: 24px;
    background: rgba(255, 255, 255, 0.72);
    backdrop-filter: blur(12px);
    box-shadow: 0 20px 50px -26px rgba(206, 106, 158, 0.85);
}

.rail__tabs {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 14px;
    background: #fdf1f7;
}

.rail__tab {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    flex: 1;
    padding: 7px 4px;
    border: none;
    border-radius: 11px;
    background: transparent;
    color: #b3a3ae;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
}

.rail__tab.is-active {
    background: #fff;
    color: #2b2430;
    box-shadow: 0 4px 12px -6px rgba(206, 106, 158, 0.9);
}

.rail__count {
    padding: 0 6px;
    border-radius: 999px;
    background: #ffe9f3;
    color: #f5147f;
    font-size: 10px;
    font-weight: 700;
}

.rail__list {
    flex: 1;
    min-height: 0;
    margin-top: 12px;
    padding-right: 4px;
    overflow-y: auto;
}

.rail__foot {
    padding-top: 12px;
}

/* ---------- buttons ---------- */

.btn {
    padding: 9px 16px;
    border: none;
    border-radius: 12px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: transform 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
}

.btn:active {
    transform: scale(0.97);
}

.btn--primary {
    background: linear-gradient(160deg, #ff4fa8, #f5147f);
    color: #fff;
    box-shadow: 0 10px 24px -10px rgba(245, 20, 127, 0.9);
}

.btn--ghost {
    background: #fff;
    color: #2b2430;
    box-shadow: 0 8px 20px -10px rgba(206, 106, 158, 0.7);
}

.btn--ghost:hover {
    background: #fff7fb;
}

.btn--link {
    padding: 9px 6px;
    background: transparent;
    color: #b3a3ae;
}

.btn--link:hover {
    color: #f5147f;
}

.btn--block {
    width: 100%;
}

@media (max-width: 980px) {
    .app {
        min-height: auto;
    }

    .stage {
        flex-direction: column;
        align-items: center;
    }

    .rail {
        width: 100%;
        max-width: 460px;
        max-height: 46vh;
    }
}
</style>
