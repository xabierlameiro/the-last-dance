import React from 'react';
import type { AppId } from '@/constants/apps';
import type { Hidden } from '@/context/windows';
import { GENIE_MS, genieFrames } from './genie';

/** The icon that opens an app. The home is the one of an app that is not in the Dock. */
export const dockIconOf = (app: AppId) =>
    document.querySelector<HTMLElement>(`[data-dock-app~='${app}']`) ??
    document.querySelector<HTMLElement>("[data-dock-app~='home']");

/** Where the icon is, or will be when the Dock comes back from under a zoomed window. */
const iconBoxOf = (app: AppId) => {
    const icon = dockIconOf(app);
    const dock = icon?.closest('nav');
    if (!icon || !dock) return undefined;
    const { left, top, width, height } = icon.getBoundingClientRect();
    const hiddenBy = Number.parseFloat(getComputedStyle(dock).translate?.split(' ')[1] ?? '') || 0;
    return { left, top: top - hiddenBy, width, height };
};

/** The box of the layout, whatever the transition in course shows. */
const layoutBox = (node: HTMLElement) => ({
    x: node.offsetLeft + node.offsetWidth / 2,
    y: node.offsetTop + node.offsetHeight / 2,
    width: node.offsetWidth,
    height: node.offsetHeight,
});

/** Goes from this look to its own with the transition of the stylesheet. */
const enterFrom = (node: HTMLElement, look: { transform: string; opacity?: string }) => {
    Object.assign(node.style, look, { transition: 'none' });
    // The browser has to see the start for the change to be a transition.
    node.getBoundingClientRect();
    Object.assign(node.style, { transform: '', opacity: '', transition: '' });
};

/** Opens from the icon of its app, unless it came with the HTML, and minimises into it. */
export const useDockMotion = (
    frame: React.RefObject<HTMLDivElement | null>,
    { app, status, isLaunched }: { app: AppId; status: Hidden | 'open'; isLaunched: boolean },
) => {
    React.useLayoutEffect(() => {
        const node = frame.current;
        const icon = iconBoxOf(app);
        if (!node || !icon) return;
        const { x, y } = layoutBox(node);
        node.style.setProperty('--to-icon-x', `${icon.left + icon.width / 2 - x}px`);
        node.style.setProperty('--to-icon-y', `${icon.top + icon.height / 2 - y}px`);
    }, [frame, app]);

    const isMinimised = status === 'minimised';
    const wasMinimised = React.useRef(isMinimised);
    const genie = React.useRef<Animation | null>(null);

    React.useLayoutEffect(() => {
        const node = frame.current;
        const icon = iconBoxOf(app);
        if (!node || !icon || wasMinimised.current === isMinimised) return;
        wasMinimised.current = isMinimised;
        if (!node.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        if (genie.current?.playState === 'running') {
            genie.current.reverse();
            return;
        }
        const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = node;
        genie.current = node.animate(genieFrames({ left, top, width, height }, icon), {
            duration: GENIE_MS,
            direction: isMinimised ? 'normal' : 'reverse',
        });
    }, [frame, app, isMinimised]);

    React.useLayoutEffect(() => {
        if (!frame.current || !isLaunched) return;
        enterFrom(frame.current, {
            transform: 'translate(calc(var(--to-icon-x) * 0.7), calc(var(--to-icon-y) * 0.7)) scale(0.3)',
            opacity: '0',
        });
    }, [frame, isLaunched]);
};

/** Changes the box of a window, and takes it there from where it is on the screen. */
export const resizeFrom = (node: HTMLElement, change: () => void) => {
    const shown = node.getBoundingClientRect();
    change();
    const box = layoutBox(node);
    const x = shown.left + shown.width / 2 - box.x;
    const y = shown.top + shown.height / 2 - box.y;
    enterFrom(node, {
        transform: `translate(${x}px, ${y}px) scale(${shown.width / box.width}, ${shown.height / box.height})`,
    });
};
