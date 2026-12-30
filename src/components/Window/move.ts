import React from 'react';

const TITLE_BAR = 38;
const KEY_STEP = 24;
const ARROWS: Partial<Record<string, [number, number]>> = {
    ArrowLeft: [-KEY_STEP, 0],
    ArrowRight: [KEY_STEP, 0],
    ArrowUp: [0, -KEY_STEP],
    ArrowDown: [0, KEY_STEP],
};

/** What does something else when it is pressed. The last one is a file of the editor, from Code Hike. */
const CONTROLS = 'a, button, input, select, code, [role=tab], .ch-editor-tab';

/** What scrolls can reach the top of the window, and its bar is not the target of its own. */
const isOnScrollbar = (target: Element, x: number) =>
    target.clientWidth > 0 && x >= target.getBoundingClientRect().left + target.clientLeft + target.clientWidth;

/** The strip on top of a window, out of what does something else there. */
export const isOnTitleBar = ({ currentTarget, target, clientX, clientY }: React.MouseEvent<HTMLElement>) =>
    target instanceof Element &&
    clientY - currentTarget.getBoundingClientRect().top <= TITLE_BAR &&
    !target.closest(CONTROLS) &&
    !isOnScrollbar(target, clientX);

const place = (node: HTMLElement, x: number, y: number) => {
    node.style.setProperty('--dx', `${x}px`);
    node.style.setProperty('--dy', `${y}px`);
};

const placeOf = (node: HTMLElement) => {
    const { left, top } = getComputedStyle(node);
    return { x: Number.parseFloat(left) || 0, y: Number.parseFloat(top) || 0 };
};

/** How far the window is from its first place. The stylesheet has the bounds, so it can be less than what was asked. */
const movedBy = (node: HTMLElement) => {
    const now = placeOf(node);
    place(node, 0, 0);
    const first = placeOf(node);
    const moved = { x: now.x - first.x, y: now.y - first.y };
    place(node, moved.x, moved.y);
    return moved;
};

/**
 * Moves a window by its title bar, or with the arrow keys when the window itself has the focus. It writes the
 * place in the element, so nothing renders while it moves.
 */
export const useMove = (isMovable: boolean) => {
    const grab = React.useRef<{ x: number; y: number } | null>(null);

    return {
        onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
            // A finger scrolls.
            if (!isMovable || event.button !== 0 || event.pointerType === 'touch' || !isOnTitleBar(event)) return;
            const node = event.currentTarget;
            const moved = movedBy(node);
            grab.current = { x: event.clientX - moved.x, y: event.clientY - moved.y };
            node.setPointerCapture(event.pointerId);
            node.dataset['moving'] = '';
        },
        onMouseDown: (event: React.MouseEvent<HTMLElement>) => {
            // Neither selects text nor takes the focus from what had it inside. On a window behind, the frame is
            // all there is to press.
            if (event.target === event.currentTarget || isOnTitleBar(event)) event.preventDefault();
        },
        onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
            if (!grab.current) return;
            place(event.currentTarget, event.clientX - grab.current.x, event.clientY - grab.current.y);
        },
        onLostPointerCapture: (event: React.PointerEvent<HTMLElement>) => {
            grab.current = null;
            delete event.currentTarget.dataset['moving'];
        },
        onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
            const step = ARROWS[event.key];
            const hasModifier = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
            if (!isMovable || !step || hasModifier || event.target !== event.currentTarget) return;
            event.preventDefault();
            const moved = movedBy(event.currentTarget);
            place(event.currentTarget, moved.x + step[0], moved.y + step[1]);
        },
    };
};
