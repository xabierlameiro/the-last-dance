import React from 'react';

/** The same width as in the stylesheet: one window at a time, that neither moves nor zooms. */
const QUERY = '(max-width: 768px)';

const subscribe = (onChange: () => void) => {
    const query = window.matchMedia?.(QUERY);
    query?.addEventListener?.('change', onChange);
    return () => query?.removeEventListener?.('change', onChange);
};

const useIsPhone = (): boolean =>
    React.useSyncExternalStore(
        subscribe,
        () => window.matchMedia?.(QUERY).matches ?? false,
        () => false,
    );

export default useIsPhone;
