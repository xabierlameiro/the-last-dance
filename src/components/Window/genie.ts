type Box = { left: number; top: number; width: number; height: number };

export const GENIE_MS = 460;

const FRAMES = 28;
const ROWS = 14;
/** How much narrower than its top the bottom is drawn. With more, the first lines stretch over all the height. */
const MAX_TAPER = 3;

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const smooth = (value: number) => {
    const t = Math.min(1, Math.max(0, value));
    return t * t * (3 - 2 * t);
};

/**
 * One moment of the way to the Dock: the bottom reaches the icon first and pulls the rest through the funnel
 * between both. A projection narrows what is drawn, and the clip gives the sides their curve.
 */
const frameAt = (time: number, window: Box, icon: Box): Keyframe => {
    const { left, top, width, height } = window;
    const end = icon.top + icon.height / 2 - top;
    const stretch = smooth(time / 0.45);
    const slide = smooth((time - 0.2) / 0.8);

    // From here on, everything is measured from the corner of the window.
    const sideAt = (y: number, from: number, to: number) => mix(from, to, stretch * smooth(y / end));
    const leftAt = (y: number) => sideAt(y, 0, icon.left - left);
    const rightAt = (y: number) => sideAt(y, width, icon.left + icon.width - left);

    const first = mix(0, end - icon.height / 4, slide);
    const last = Math.max(first + 1, mix(height, end, stretch));
    const topWidth = rightAt(first) - leftAt(first);
    const bottomWidth = Math.max(rightAt(last) - leftAt(last), topWidth / MAX_TAPER);
    const bottomLeft = (leftAt(last) + rightAt(last) - bottomWidth) / 2;
    const taper = topWidth / bottomWidth;
    const slant = taper * bottomLeft - leftAt(first);

    const clip = (sideOf: (y: number) => number, row: number) => {
        const depth = 1 + (taper - 1) * row;
        const y = (first + row * (taper * last - first)) / depth;
        const x = ((sideOf(y) * depth - leftAt(first) - row * slant) * width) / topWidth;
        return `${x.toFixed(1)}px ${(row * height).toFixed(1)}px`;
    };
    const rows = Array.from({ length: ROWS + 1 }, (_, index) => index / ROWS);
    const matrix = [
        [topWidth / width, 0, 0, 0],
        [slant / height, (taper * last - first) / height, 0, (taper - 1) / height],
        [0, 0, 1, 0],
        [leftAt(first), first, 0, 1],
    ];

    return {
        transformOrigin: '0 0',
        transform: `matrix3d(${matrix.flat().join(', ')})`,
        clipPath: `polygon(${[
            ...rows.map((row) => clip(leftAt, row)),
            ...rows.toReversed().map((row) => clip(rightAt, row)),
        ].join(', ')})`,
        opacity: time > 0.9 ? (1 - time) / 0.1 : 1,
        visibility: 'visible',
    };
};

/** The way of a window into its icon, as macOS does it. */
export const genieFrames = (window: Box, icon: Box): Keyframe[] =>
    Array.from({ length: FRAMES + 1 }, (_, index) => frameAt(index / FRAMES, window, icon));
