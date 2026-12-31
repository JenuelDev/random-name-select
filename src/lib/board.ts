export interface BoardLayout {
    cols: number;
    rows: number;
    /** One entry per tile, row by row; null is an empty tile. */
    tiles: Array<string | null>;
}

function wrap(words: string[], width: number): string[] | null {
    const lines: string[] = [];
    for (const word of words) {
        if (Array.from(word).length > width) return null;
        const last = lines[lines.length - 1];
        if (last !== undefined && Array.from(`${last} ${word}`).length <= width) lines[lines.length - 1] = `${last} ${word}`;
        else lines.push(word);
    }
    return lines;
}

function place(lines: string[], cols: number, rows: number): BoardLayout {
    const tiles: Array<string | null> = Array(cols * rows).fill(null);
    const top = Math.floor((rows - lines.length) / 2);
    lines.forEach((line, i) => {
        const chars = Array.from(line);
        const left = Math.floor((cols - chars.length) / 2);
        chars.forEach((char, j) => {
            if (char !== " ") tiles[(top + i) * cols + left + j] = char;
        });
    });
    return { cols, rows, tiles };
}

/** Centres text on the letter board. Longer names get a finer grid, so the board itself never changes size. */
export function layoutBoard(text: string): BoardLayout {
    const words = text.trim().toUpperCase().split(/\s+/).filter(Boolean);

    const lines = wrap(words, 14);
    if (lines && (lines.length <= 1 || lines.length === 3)) return place(lines, 14, 3);
    if (lines && (lines.length === 2 || lines.length === 4)) return place(lines, 18, 4);

    const clipped = words.map((w) => (Array.from(w).length > 22 ? Array.from(w).slice(0, 21).join("") + "…" : w));
    return place((wrap(clipped, 22) || []).slice(0, 5), 24, 5);
}
