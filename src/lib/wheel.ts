export interface WedgeColor {
    fill: string;
    ink: string;
}

const DARK = "#1a1033";
const LIGHT = "#ffffff";

/** Ordered so that neighbours contrast in both hue and lightness. */
export const PALETTE: WedgeColor[] = [
    { fill: "#e5243b", ink: LIGHT },
    { fill: "#ffc629", ink: DARK },
    { fill: "#1668dc", ink: LIGHT },
    { fill: "#ff7f1f", ink: DARK },
    { fill: "#7a35d9", ink: LIGHT },
    { fill: "#19c3b2", ink: DARK },
    { fill: "#d6246e", ink: LIGHT },
    { fill: "#0c8a4b", ink: LIGHT }
];

export function wedgeColor(index: number, count: number): WedgeColor {
    // The last wedge touches the first, so it must not land on the same colour.
    if (count > 1 && index === count - 1 && index % PALETTE.length === 0) return PALETTE[4];
    return PALETTE[index % PALETTE.length];
}

export interface StackedLetter {
    char: string;
    /** Distance of the letter's centre from the hub. */
    r: number;
    size: number;
}

// Rough metrics of Barlow Condensed Bold capitals, in em.
const CAP_WIDTH = 0.56;
const LINE = 0.8;
const MIN_STACKED_SIZE = 10;

/**
 * Stacks a name's letters from the rim towards the hub, shrinking each one to the wedge's width at that depth.
 * Returns null when the name can't be stacked at a readable size.
 */
export function stackLetters(name: string, sliceDeg: number, outer: number, inner: number): StackedLetter[] | null {
    const halfTan = Math.tan((Math.min(sliceDeg / 2, 60) * Math.PI) / 180);
    const chars = Array.from(name);

    for (let base = 34; base >= MIN_STACKED_SIZE; base--) {
        const letters: StackedLetter[] = [];
        let r = outer;
        for (const char of chars) {
            if (char === " ") {
                r -= base * 0.4;
                continue;
            }
            const size = Math.min(base, ((r - base * LINE) * 2 * halfTan * 0.86) / CAP_WIDTH);
            if (size < MIN_STACKED_SIZE) break;
            letters.push({ char, r: r - (size * LINE) / 2, size });
            r -= size * LINE;
        }
        const complete = letters.length === chars.filter((c) => c !== " ").length;
        if (complete && r >= inner) return letters;
    }
    return null;
}

export interface RadialLabel {
    lines: string[];
    /** 0 when the name would be too small to read. */
    size: number;
}

const MAX_LINE = 20;

/** Every way to break words into at most `max` lines. */
function splits(words: string[], max: number): string[][] {
    if (max <= 1 || words.length <= 1) return [[words.join(" ")]];
    const result = [[words.join(" ")]];
    for (let i = 1; i < words.length; i++) {
        for (const rest of splits(words.slice(i), max - 1)) result.push([words.slice(0, i).join(" "), ...rest]);
    }
    return result;
}

/** Writes a name along the wedge's radius, using up to three lines when that lets the letters be larger. */
export function radialLabel(name: string, sliceDeg: number, outer: number, inner: number): RadialLabel {
    const halfTan = Math.tan((Math.min(sliceDeg / 2, 60) * Math.PI) / 180);
    const words = name.split(" ").slice(0, 8);
    let best: RadialLabel = { lines: [], size: 0 };

    for (const split of splits(words, 3)) {
        const lines = split.map((line) => {
            const chars = Array.from(line);
            return chars.length > MAX_LINE ? chars.slice(0, MAX_LINE - 1).join("") + "…" : line;
        });
        const longest = Math.max(1, ...lines.map((line) => Array.from(line).length));
        const byLength = (outer - inner) / (longest * CAP_WIDTH);
        const byWidth = (inner * 2 * halfTan * 1.15) / lines.length;
        const size = Math.min(28, byLength, byWidth);
        if (size > best.size) best = { lines, size };
    }
    return best.size < 6 ? { lines: [], size: 0 } : best;
}
