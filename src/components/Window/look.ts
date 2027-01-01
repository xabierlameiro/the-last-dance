import type { AppId } from '@/constants/apps';

/** What the visitor did to a window and only its elements know. */
export type Look = {
    x: string;
    y: string;
    isZoomed: boolean;
    scrolls: { selector: string; index: number; ratio: number }[];
};

/** The classes do not change with the language. */
const selectorOf = (node: Element): string =>
    node.tagName.toLowerCase() + [...node.classList].map((name) => `.${CSS.escape(name)}`).join('');

const scrollsOf = (frame: Element): Look['scrolls'] =>
    [...frame.querySelectorAll('*')]
        .filter((node) => node.scrollTop > 0)
        .map((node) => {
            const selector = selectorOf(node);
            return {
                selector,
                index: [...frame.querySelectorAll(selector)].indexOf(node),
                // The same text is longer in one language than in another.
                ratio: node.scrollTop / (node.scrollHeight - node.clientHeight),
            };
        });

export const lookOf = (app: AppId): Look | undefined => {
    const frame = document.querySelector<HTMLElement>(`[data-testid='dialog'][data-app='${app}']`);
    if (!frame) return undefined;
    return {
        x: frame.style.getPropertyValue('--dx'),
        y: frame.style.getPropertyValue('--dy'),
        isZoomed: frame.dataset['zoomed'] !== undefined,
        scrolls: scrollsOf(frame),
    };
};

/** The zoom is not here: the window renders with it. */
export const applyLook = (frame: HTMLElement, { x, y, scrolls }: Look) => {
    if (x) frame.style.setProperty('--dx', x);
    if (y) frame.style.setProperty('--dy', y);
    for (const { selector, index, ratio } of scrolls) {
        const node = frame.querySelectorAll(selector)[index];
        if (node) node.scrollTop = ratio * (node.scrollHeight - node.clientHeight);
    }
};
