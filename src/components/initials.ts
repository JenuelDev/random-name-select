/** First letters of the first two words, e.g. "Aling Nena" -> "AN". Used as the avatar fallback. */
export function initials(name: string) {
    const words = (name || "").trim().split(/\s+/).filter(Boolean).slice(0, 2);
    if (!words.length) return "?";
    return words.map((word) => word[0]).join("").toUpperCase();
}
