<script lang="ts" setup>
import { computed, onBeforeUnmount, ref } from "vue";
import TokSound from "../assets/soundeffects/tok.mp3";
import type { Item } from "../lib/types";
import { PALETTE, radialLabel, stackLetters, wedgeColor } from "../lib/wheel";

const props = defineProps<{ items: Item[]; winnerIndex: number | null; muted?: boolean }>();
const emit = defineEmits<{ (e: "start"): void; (e: "finish", index: number): void }>();

const SIZE = 440;
const CENTER = SIZE / 2;
const RADIUS = 186;
const LABEL_OUTER = RADIUS - 18;
const LABEL_INNER = 62;
const PEG_RADIUS = RADIUS - 5;
const MAX_PEGS = 72;
const BULBS = 28;

const rotation = ref(0);
const flap = ref(0);
const spinning = ref(false);

const count = computed(() => props.items.length);
const sliceAngle = computed(() => (count.value ? 360 / count.value : 360));
const canSpin = computed(() => !spinning.value && count.value >= 2);

function polar(angleDeg: number, r: number) {
    const a = (angleDeg * Math.PI) / 180;
    return { x: CENTER + r * Math.cos(a), y: CENTER + r * Math.sin(a) };
}

/** A wedge centred at 12 o'clock; each one is then rotated into place. */
function wedgePath(angle: number) {
    const p1 = polar(-90 - angle / 2, RADIUS);
    const p2 = polar(-90 + angle / 2, RADIUS);
    return `M ${CENTER} ${CENTER} L ${p1.x} ${p1.y} A ${RADIUS} ${RADIUS} 0 ${angle > 180 ? 1 : 0} 1 ${p2.x} ${p2.y} Z`;
}

const path = computed(() => wedgePath(sliceAngle.value));

const wedges = computed(() => {
    const s = sliceAngle.value;
    const names = props.items.map((item) => (item.name || "").trim().replace(/\s+/g, " ").toUpperCase());

    // One lettering style for the whole wheel: stacked if every name fits that way, otherwise along the radius.
    const stacks = names.map((name) => stackLetters(name, s, LABEL_OUTER, LABEL_INNER));
    const stacked = stacks.every(Boolean);

    return names.map((name, i) => {
        return {
            color: wedgeColor(i, count.value),
            transform: `rotate(${i * s} ${CENTER} ${CENTER})`,
            letters: stacked ? stacks[i] : null,
            radial: stacked ? null : radialLabel(name, s, LABEL_OUTER, LABEL_INNER)
        };
    });
});

const pegs = computed(() => {
    if (count.value < 2 || count.value > MAX_PEGS) return [];
    return props.items.map((_, i) => polar(-90 + (i + 0.5) * sliceAngle.value, PEG_RADIUS));
});

// Stand-in wedges so an empty wheel still looks like a wheel.
const blankPath = wedgePath(360 / PALETTE.length);
const blanks = PALETTE.map((color, i) => ({
    fill: color.fill,
    transform: `rotate(${(i * 360) / PALETTE.length} ${CENTER} ${CENTER})`
}));

const bulbs = Array.from({ length: BULBS }, (_, i) => polar(-90 + ((i + 0.5) * 360) / BULBS, 201));

const tickPool = Array.from({ length: 6 }, () => {
    const audio = new Audio(TokSound);
    audio.playbackRate = 2.4;
    audio.volume = 0.35;
    return audio;
});
let tickCursor = 0;
let lastTickAt = 0;

function playTick() {
    if (props.muted) return;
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

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const s = sliceAngle.value;
    const target = Math.floor(Math.random() * count.value);
    const jitter = (Math.random() - 0.5) * s * 0.7;

    const from = ((rotation.value % 360) + 360) % 360;
    const delta = (((jitter - target * s - from) % 360) + 360) % 360;
    const total = 360 * (calm ? 0 : 6) + delta;
    const duration = calm ? 900 : 5600;
    const startAt = performance.now();

    spinning.value = true;
    emit("start");

    let lastSlice = Math.floor((from + s / 2) / s);
    let lastFrame = startAt;
    const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - startAt) / duration));
        rotation.value = from + total * (1 - Math.pow(1 - t, 4));

        // Each passing peg knocks the pointer aside, then it springs back.
        flap.value *= Math.exp(-(now - lastFrame) / 70);
        lastFrame = now;
        const slice = Math.floor((rotation.value + s / 2) / s);
        if (slice !== lastSlice) {
            lastSlice = slice;
            flap.value = calm ? 0 : -24;
            playTick();
        }

        if (t < 1) {
            raf = requestAnimationFrame(step);
            return;
        }
        rotation.value = (from + total) % 360;
        flap.value = 0;
        spinning.value = false;
        emit("finish", target);
    };
    raf = requestAnimationFrame(step);
}

onBeforeUnmount(() => cancelAnimationFrame(raf));

defineExpose({ spin });
</script>

<template>
    <div class="wheel" :class="{ 'is-spinning': spinning, 'is-won': winnerIndex !== null }">
        <div class="wheel__disc" :style="{ transform: `rotate(${rotation}deg)` }" aria-hidden="true">
            <svg :viewBox="`0 0 ${SIZE} ${SIZE}`">
                <defs>
                    <radialGradient id="wheelShade" gradientUnits="userSpaceOnUse" :cx="CENTER" :cy="CENTER" :r="RADIUS">
                        <stop offset="25%" stop-color="#0a1036" stop-opacity="0.38" />
                        <stop offset="62%" stop-color="#0a1036" stop-opacity="0" />
                    </radialGradient>
                </defs>

                <circle :cx="CENTER" :cy="CENTER" :r="RADIUS" fill="#0a1036" />

                <g v-if="!count" opacity="0.45">
                    <path v-for="(blank, i) in blanks" :key="i" :d="blankPath" :fill="blank.fill" :transform="blank.transform" />
                </g>

                <g
                    v-for="(wedge, i) in wedges"
                    :key="i"
                    class="wedge"
                    :class="{ 'wedge--dim': winnerIndex !== null && winnerIndex !== i }"
                    :transform="wedge.transform"
                >
                    <circle v-if="count === 1" :cx="CENTER" :cy="CENTER" :r="RADIUS" :fill="wedge.color.fill" />
                    <path v-else :d="path" :fill="wedge.color.fill" stroke="#fff" stroke-opacity="0.55" stroke-width="1" />
                </g>

                <circle :cx="CENTER" :cy="CENTER" :r="RADIUS" fill="url(#wheelShade)" />

                <g
                    v-for="(wedge, i) in wedges"
                    :key="`label-${i}`"
                    class="wedge"
                    :class="{ 'wedge--dim': winnerIndex !== null && winnerIndex !== i }"
                    :transform="wedge.transform"
                >
                    <template v-if="wedge.letters">
                        <text
                            v-for="(letter, j) in wedge.letters"
                            :key="j"
                            :x="CENTER"
                            :y="CENTER - letter.r + letter.size * 0.35"
                            :font-size="letter.size"
                            :fill="wedge.color.ink"
                            text-anchor="middle"
                        >
                            {{ letter.char }}
                        </text>
                    </template>
                    <g v-else-if="wedge.radial" :transform="`rotate(-90 ${CENTER} ${CENTER})`">
                        <text
                            v-for="(line, j) in wedge.radial.lines"
                            :key="j"
                            :x="CENTER + LABEL_OUTER"
                            :y="CENTER + wedge.radial.size * (0.35 + (j - (wedge.radial.lines.length - 1) / 2) * 0.95)"
                            :font-size="wedge.radial.size"
                            :fill="wedge.color.ink"
                            text-anchor="end"
                        >
                            {{ line }}
                        </text>
                    </g>
                </g>

                <circle v-for="(peg, i) in pegs" :key="i" :cx="peg.x" :cy="peg.y" r="3" fill="#fff" stroke="#0a1036" stroke-opacity="0.35" />
            </svg>
        </div>

        <svg class="wheel__frame" :viewBox="`0 0 ${SIZE} ${SIZE}`" aria-hidden="true">
            <circle :cx="CENTER" :cy="CENTER" r="201" fill="none" stroke="#b97a00" stroke-width="31" />
            <circle :cx="CENTER" :cy="CENTER" r="201" fill="none" stroke="#ffc629" stroke-width="27" />
            <circle :cx="CENTER" :cy="CENTER" r="201" fill="none" stroke="#e39a0b" stroke-width="15" />
            <circle v-for="(bulb, i) in bulbs" :key="i" class="bulb" :cx="bulb.x" :cy="bulb.y" r="5" />

            <g :transform="`rotate(${flap} ${CENTER} 12)`">
                <path
                    :d="`M ${CENTER - 17} 4 Q ${CENTER} -8 ${CENTER + 17} 4 L ${CENTER + 2.5} 42 Q ${CENTER} 46 ${CENTER - 2.5} 42 Z`"
                    fill="#fff"
                    stroke="#0a1036"
                    stroke-width="3"
                    stroke-linejoin="round"
                />
                <circle :cx="CENTER" cy="12" r="5" fill="#e5243b" />
            </g>
        </svg>

        <button class="wheel__spin" type="button" :disabled="!canSpin" @click="spin">SPIN</button>
    </div>
</template>

<style scoped>
.wheel {
    position: relative;
    display: grid;
    place-items: center;
    width: min(100%, 660px, max(300px, calc(100vh - 332px)));
    aspect-ratio: 1;
    border-radius: 50%;
    box-shadow: 0 18px 40px -8px rgba(0, 0, 0, 0.55);
}

.wheel__disc,
.wheel__frame {
    position: absolute;
    inset: 0;
}

.wheel__disc {
    will-change: transform;
}

.wheel__disc svg {
    display: block;
    width: 100%;
    height: 100%;
}

.wheel__frame {
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
}

.wedge {
    transition: opacity 0.35s ease;
}

.wedge--dim {
    opacity: 0.4;
}

.wedge text {
    font-family: var(--font-display);
    font-weight: 700;
    user-select: none;
}

.bulb {
    fill: #fff6d6;
}

.bulb:nth-of-type(even) {
    fill: #ffe08a;
}

.is-spinning .bulb,
.is-won .bulb {
    animation: bulb 0.8s steps(1) infinite;
}

.is-spinning .bulb:nth-of-type(even),
.is-won .bulb:nth-of-type(even) {
    animation-delay: -0.4s;
}

.is-won .bulb {
    animation-iteration-count: 6;
}

@keyframes bulb {
    0% {
        fill: #fffdf2;
    }
    50% {
        fill: #a86a00;
    }
}

.wheel__spin {
    position: relative;
    width: 23%;
    aspect-ratio: 1;
    border: 0;
    border-radius: 50%;
    background: var(--red);
    color: #fff;
    font-family: var(--font-display);
    font-size: clamp(18px, 3.4vh, 32px);
    font-weight: 700;
    letter-spacing: 0.04em;
    cursor: pointer;
    box-shadow: 0 0 0 5px #fff, 0 0 0 9px var(--stage-deep), inset 0 -6px 0 rgba(0, 0, 0, 0.2);
    transition: transform 0.15s ease, background 0.15s ease;
}

.wheel__spin:hover:not(:disabled) {
    background: #f53a50;
    transform: scale(1.04);
}

.wheel__spin:active:not(:disabled) {
    transform: scale(0.96);
}

.wheel__spin:focus-visible {
    outline: 4px solid var(--gold);
    outline-offset: 10px;
}

.wheel__spin:disabled {
    background: #56609c;
    color: #d5daf7;
    cursor: not-allowed;
}

/* Mid-spin the hub can't be pressed, but it should still read as live. */
.is-spinning .wheel__spin:disabled {
    background: var(--red);
    color: #fff;
    cursor: progress;
}
</style>
