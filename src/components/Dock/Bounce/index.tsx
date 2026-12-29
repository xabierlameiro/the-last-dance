import React from 'react';
import { useLinkStatus } from '@/navigation';

/** What opens sooner than this needs no notice. */
const DELAY_MS = 150;

const JUMP: Keyframe[] = [
    { translate: '0 0', easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
    { translate: '0 -16px', easing: 'cubic-bezier(0.6, 0, 0.8, 0.3)' },
    { translate: '0 0' },
];
const DIM: Keyframe[] = [{ opacity: 0.55 }, { opacity: 0.55 }];

const wait = (icon: HTMLElement): Animation => {
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return icon.animate(isStill ? DIM : JUMP, { delay: DELAY_MS, duration: 640, iterations: Infinity });
};

/** Lets the icon land. Before the first jump there is nothing to finish. */
const settle = (animation: Animation) => {
    const jump = animation.effect?.getComputedTiming().currentIteration;
    if (typeof jump === 'number') animation.effect?.updateTiming({ iterations: jump + 1 });
    else animation.cancel();
};

type Props = {
    /** Its first page has arrived, but it only redirects to the one with the window. */
    isRedirecting?: boolean;
};

/**
 * @description Goes inside a link of the Dock: its icon bounces while the page loads, as in macOS. A link of the
 * folder moves the icon of the folder, because its panel closes. With reduced motion the icon only dims.
 */
const Bounce = ({ isRedirecting = false }: Props) => {
    const { pending } = useLinkStatus();
    const isWaiting = pending || isRedirecting;
    const marker = React.useRef<HTMLSpanElement>(null);

    React.useEffect(() => {
        const icon = marker.current?.closest('nav > ul > li')?.querySelector('img');
        if (!isWaiting || !icon) return undefined;
        const animation = wait(icon);
        return () => settle(animation);
    }, [isWaiting]);

    return <span ref={marker} hidden data-waiting={isWaiting || undefined} />;
};

export default Bounce;
