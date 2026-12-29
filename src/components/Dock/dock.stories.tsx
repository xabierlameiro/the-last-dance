// Button.stories.js|jsx

import React from 'react';
import Dock from '.';
import { useWindows, WindowsProvider } from '@/context/windows';

export default {
    /* 👇 The title prop is optional.
     * See https://storybook.js.org/docs/react/configure/overview#configure-story-loading
     * to learn how to generate automatic titles
     */
    title: 'Dock / Buttons',
    component: Dock,
};

export const Primary = () => (
    <WindowsProvider>
        <Dock />
    </WindowsProvider>
);

const OpenWindows = ({ children }: { children: React.ReactNode }) => {
    const { dispatch } = useWindows();
    React.useEffect(() => {
        dispatch({ type: 'mount', app: 'bitcoin' });
        dispatch({ type: 'mount', app: 'nextLeak' });
        dispatch({ type: 'mount', app: 'terminal' });
        dispatch({ type: 'hide', app: 'terminal', how: 'minimised', toDesktop: false });
    }, [dispatch]);
    return children;
};

export const SeveralAppsRunning = () => (
    <WindowsProvider>
        <OpenWindows>
            <Dock />
        </OpenWindows>
    </WindowsProvider>
);
