import type React from 'react';

const LINE = 16;

const scrolls = (node: Element, x: number, y: number) => {
    if (node.scrollHeight <= node.clientHeight) return false;
    const { left, right, top, bottom } = node.getBoundingClientRect();
    if (x < left || x > right || y < top || y > bottom) return false;
    return ['auto', 'scroll'].includes(getComputedStyle(node).overflowY);
};

/** Gives the wheel to what is under the pointer in a window that does not get it. */
export const scrollUnder = ({ currentTarget, clientX, clientY, deltaY, deltaMode, ctrlKey }: React.WheelEvent) => {
    // With Control it is the zoom of the browser.
    if (ctrlKey) return;
    // The last one is the deepest.
    const target = [...currentTarget.querySelectorAll('*')].findLast((node) => scrolls(node, clientX, clientY));
    target?.scrollBy({ top: deltaMode === WheelEvent.DOM_DELTA_LINE ? deltaY * LINE : deltaY });
};
