import React from 'react';
import type { AppId } from '@/constants/apps';
import { dockIconOf } from './motion';

/**
 * The window in front has the focus, where it was the last time. Not the one that came with the HTML: there the
 * page starts as any other. Gives what remembers the place.
 */
export const useWindowFocus = (
    frame: React.RefObject<HTMLDivElement | null>,
    { isFront, isLaunched }: { isFront: boolean; isLaunched: boolean },
) => {
    const last = React.useRef<HTMLElement | null>(null);
    const isServed = React.useRef(!isLaunched && isFront);

    React.useEffect(() => {
        const node = frame.current;
        if (!isFront || !node) return;
        const wasServed = isServed.current;
        isServed.current = false;
        if (wasServed || node.contains(document.activeElement)) return;
        if (node.contains(last.current)) last.current?.focus({ preventScroll: true });
        // What had it may be hidden now.
        if (!node.contains(document.activeElement)) node.focus({ preventScroll: true });
    }, [frame, isFront]);

    return (event: React.FocusEvent<HTMLElement>) => {
        if (event.target !== event.currentTarget) last.current = event.target;
    };
};

/** When the last window goes, the focus goes to its icon. Out of the frame, which may be gone with it. */
export const useFocusOnIcon = (app: AppId, front: AppId | null) => {
    const wasFront = React.useRef(front === app);

    React.useEffect(() => {
        if (wasFront.current && !front) dockIconOf(app)?.focus({ preventScroll: true });
        wasFront.current = front === app;
    }, [app, front]);
};
