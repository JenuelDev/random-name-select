<script lang="ts" setup>
import { computed, onBeforeUnmount, ref } from "vue";
import TokSound from "../assets/soundeffects/tok.mp3";

interface WheelItem {
    name: string;
    nickName: string;
    img?: string;
    selectedType?: string;
}

const props = defineProps<{ items: WheelItem[]; disabled?: boolean }>();
const emit = defineEmits<{ (e: "start"): void; (e: "finish", index: number): void }>();

const SIZE = 400;
const CENTER = SIZE / 2;
const RADIUS = 186;

const rotation = ref(0);
const spinning = ref(false);
const winningIndex = ref<number | null>(null);

const count = computed(() => props.items.length);
const sliceAngle = computed(() => (count.value ? 360 / count.value : 360));
const canSpin = computed(() => !spinning.value && !props.disabled && count.value >= 2);

// Labels hang inward from the rim; this is how much room there is before the hub.
const LABEL_START = RADIUS - 26;
const LABEL_ROOM = LABEL_START - 80;

// Slices get thinner as the roster grows, so scale the labels down with them.
const labelSize = computed(() => Math.max(9, Math.min(19, sliceAngle.value * 0.55)));
const showLabels = computed(() => count.value <= 30);

function polar(angleDeg: number, r: number) {
    const a = (angleDeg * Math.PI) / 180;
    return { x: CENTER + r * Math.cos(a), y: CENTER + r * Math.sin(a) };
}

// Slice 0 is centred at 12 o'clock so a rotation of 0 parks it under the pointer.
function sliceStart(i: number) {
    return -90 - sliceAngle.value / 2 + i * sliceAngle.value;
}

function slicePath(i: number) {
    const s = sliceAngle.value;
    const p1 = polar(sliceStart(i), RADIUS);
    const p2 = polar(sliceStart(i) + s, RADIUS);
    return `M ${CENTER} ${CENTER} L ${p1.x} ${p1.y} A ${RADIUS} ${RADIUS} 0 ${s > 180 ? 1 : 0} 1 ${p2.x} ${p2.y} Z`;
}

function labelTransform(i: number) {
    return `rotate(${sliceStart(i) + sliceAngle.value / 2} ${CENTER} ${CENTER})`;
}

// Long names shrink to fit the radial band rather than getting chopped to nothing.
const labels = computed(() =>
    props.items.map((item, i) => {
        const name = (item.name || "").toUpperCase();
        const text = name.length > 16 ? name.slice(0, 15) + "…" : name;
        const fit = LABEL_ROOM / Math.max(1, text.length * 0.72);
        return {
            text,
            size: Math.max(8, Math.min(labelSize.value, fit)),
            transform: labelTransform(i)
        };
    })
);

const dots = computed(() => props.items.map((_, i) => polar(sliceStart(i), RADIUS - 15)));

const tickPool = Array.from({ length: 6 }, () => {
    const audio = new Audio(TokSound);
    audio.playbackRate = 2.4;
    audio.volume = 0.35;
    return audio;
});
let tickCursor = 0;
let lastTickAt = 0;

function playTick() {
    const now = performance.now();
    if (now - lastTickAt < 45) return;
    lastTickAt = now;
    tickCursor = (tickCursor + 1) % tickPool.length;
    const audio = tickPool[tickCursor];
    audio.currentTime = 0;
    audio.play().catch(() => {});
}

let raf = 0;

function spin() {
    if (!canSpin.value) return;

    const s = sliceAngle.value;
    const target = Math.floor(Math.random() * count.value);
    const jitter = (Math.random() - 0.5) * s * 0.55;

    const from = rotation.value;
    const normalized = ((from % 360) + 360) % 360;
    let delta = ((360 - target * s) % 360) + jitter - normalized;
    while (delta < 0) delta += 360;

    const total = 360 * 6 + delta;
    const duration = 5200;
    const startAt = performance.now();

    winningIndex.value = null;
    spinning.value = true;
    emit("start");

    let lastSlice = -1;
    const step = (now: number) => {
        const t = Math.min(1, (now - startAt) / duration);
        rotation.value = from + total * (1 - Math.pow(1 - t, 4));

        const slice = Math.floor((rotation.value + s / 2) / s);
        if (slice !== lastSlice) {
            if (lastSlice !== -1) playTick();
            lastSlice = slice;
        }

        if (t < 1) {
            raf = requestAnimationFrame(step);
            return;
        }
        rotation.value = from + total;
        spinning.value = false;
        winningIndex.value = target;
        emit("finish", target);
    };
    raf = requestAnimationFrame(step);
}

function reset() {
    winningIndex.value = null;
}

onBeforeUnmount(() => cancelAnimationFrame(raf));

defineExpose({ spin, reset });
</script>

<template>
    <div class="wheel">
        <div class="wheel__pointer" />

        <div class="wheel__disc" :style="{ transform: `rotate(${rotation}deg)` }">
            <svg :viewBox="`0 0 ${SIZE} ${SIZE}`" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="winSlice" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#ff4fa8" />
                        <stop offset="100%" stop-color="#f5147f" />
                    </linearGradient>
                </defs>

                <circle :cx="CENTER" :cy="CENTER" :r="RADIUS + 8" fill="#ffffff" />

                <!-- A lone name can't be spun for, so it stays a resting slice: pink means winner. -->
                <template v-if="count === 1">
                    <circle :cx="CENTER" :cy="CENTER" :r="RADIUS" fill="#fff5fa" stroke="#fbe3ee" stroke-width="1" />
                    <text :x="CENTER" :y="CENTER - 110" class="wheel__label" text-anchor="middle" font-size="20">
                        {{ labels[0].text }}
                    </text>
                </template>

                <template v-else>
                    <g v-for="(item, i) in items" :key="`${item.name}-${i}`">
                        <path
                            :d="slicePath(i)"
                            :fill="winningIndex === i ? 'url(#winSlice)' : i % 2 === 0 ? '#ffffff' : '#fff5fa'"
                            stroke="#fbe3ee"
                            stroke-width="1"
                        />
                        <text
                            v-if="showLabels"
                            :x="CENTER + LABEL_START"
                            :y="CENTER"
                            :transform="labels[i].transform"
                            :font-size="labels[i].size"
                            class="wheel__label"
                            :class="{ 'wheel__label--win': winningIndex === i }"
                            text-anchor="end"
                            dominant-baseline="middle"
                        >
                            {{ labels[i].text }}
                        </text>
                    </g>

                    <circle
                        v-for="(dot, i) in dots"
                        :key="`dot-${i}`"
                        :cx="dot.x"
                        :cy="dot.y"
                        r="3.5"
                        :fill="i % 2 === 0 ? '#ff4fa8' : '#ffc2de'"
                    />
                </template>
            </svg>
        </div>

        <button class="wheel__spin" :class="{ 'is-busy': spinning }" type="button" :disabled="!canSpin" @click="spin">
            {{ spinning ? "…" : "SPIN" }}
        </button>
    </div>
</template>

<style scoped>
.wheel {
    position: relative;
    width: min(78vh, 460px);
    aspect-ratio: 1;
    display: grid;
    place-items: center;
}

.wheel__disc {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 26px 60px -18px rgba(206, 106, 158, 0.45), 0 4px 14px rgba(206, 106, 158, 0.12);
    will-change: transform;
}

.wheel__disc svg {
    display: block;
    width: 100%;
    height: 100%;
}

.wheel__label {
    font-family: Poppins, Inter, system-ui, sans-serif;
    font-weight: 700;
    letter-spacing: 0.08em;
    fill: #b3a3ae;
    user-select: none;
}

.wheel__label--win {
    fill: #ffffff;
}

.wheel__pointer {
    position: absolute;
    top: -14px;
    left: 50%;
    z-index: 3;
    width: 34px;
    height: 46px;
    transform: translateX(-50%);
    background: linear-gradient(180deg, #ff4fa8, #f5147f);
    clip-path: polygon(50% 100%, 0 0, 100% 0);
    filter: drop-shadow(0 6px 10px rgba(245, 20, 127, 0.4));
}

.wheel__spin {
    position: absolute;
    z-index: 2;
    width: 27%;
    aspect-ratio: 1;
    border: none;
    border-radius: 50%;
    background: linear-gradient(160deg, #ff4fa8, #f5147f);
    color: #fff;
    font-family: Poppins, Inter, system-ui, sans-serif;
    font-size: clamp(13px, 2.4vh, 19px);
    font-weight: 700;
    letter-spacing: 0.12em;
    cursor: pointer;
    box-shadow: 0 14px 30px -6px rgba(245, 20, 127, 0.6), 0 0 0 10px rgba(255, 255, 255, 0.9);
    transition: transform 0.15s ease, box-shadow 0.2s ease;
}

.wheel__spin:hover:not(:disabled) {
    transform: scale(1.05);
}

.wheel__spin:active:not(:disabled) {
    transform: scale(0.97);
}

.wheel__spin:disabled {
    background: linear-gradient(160deg, #e6dbe2, #d3c5ce);
    box-shadow: 0 8px 20px -8px rgba(150, 130, 140, 0.5), 0 0 0 10px rgba(255, 255, 255, 0.9);
    cursor: not-allowed;
}

/* Mid-spin the hub is unclickable but should still read as live, not switched off. */
.wheel__spin.is-busy:disabled {
    background: linear-gradient(160deg, #ff4fa8, #f5147f);
    box-shadow: 0 14px 30px -6px rgba(245, 20, 127, 0.6), 0 0 0 10px rgba(255, 255, 255, 0.9);
    cursor: progress;
}
</style>
