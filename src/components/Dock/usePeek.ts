import React from 'react';

/** How near the bottom calls the Dock, and how far from it sends it back. */
const EDGE = 8;
const REACH = 100;

/**
 * Marks the Dock while the pointer asks for it at the bottom of the screen. It writes the mark in the element, so
 * nothing renders while the pointer moves, and the stylesheet only looks at it over a zoomed window.
 */
const usePeek = (dock: React.RefObject<HTMLElement | null>) => {
    React.useEffect(() => {
        const follow = ({ clientY, target, pointerType }: PointerEvent) => {
            const node = dock.current;
            if (!node || pointerType === 'touch') return;
            const above = window.innerHeight - clientY;
            // A quick pointer goes out of the page without a stop at the edge.
            if (above <= EDGE) node.dataset['peek'] = '';
            else if (above > REACH && !(target instanceof Node && node.contains(target))) delete node.dataset['peek'];
        };
        const root = document.documentElement;
        window.addEventListener('pointermove', follow, { passive: true });
        root.addEventListener('pointerleave', follow);
        return () => {
            window.removeEventListener('pointermove', follow);
            root.removeEventListener('pointerleave', follow);
        };
    }, [dock]);
};

export default usePeek;
