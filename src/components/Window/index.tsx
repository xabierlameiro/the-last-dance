'use client';

import React from 'react';
import { catchError } from 'next/error';
import { flushSync } from 'react-dom';
import { useIntl } from 'react-intl';
import { apps, type AppId } from '@/constants/apps';
import { useWindows, WindowContext } from '@/context/windows';
import { clx } from '@/helpers';
import CrashNotice from './CrashNotice';
import { useFocusOnIcon, useWindowFocus } from './focus';
import { applyLook } from './look';
import { resizeFrom, useDockMotion } from './motion';
import { isOnTitleBar, useMove } from './move';
import { scrollUnder } from './scroll';
import useIsPhone from '@/hooks/useIsPhone';
import styles from './window.module.css';

type Props = { app: AppId; children: React.ReactNode };

/** An error inside takes this window only. */
const Boundary = catchError((_: object, error) => <CrashNotice {...error} />);

/** Longer than the exit of `window.module.css`. */
const EXIT_MS = 200;
/** Over the other windows, and under a sheet: the next one comes to front while this one is still leaving. */
const LEAVING_LAYER = 30;

const Frame = ({ app, children }: Props) => {
    const { formatMessage: f } = useIntl();
    const { state, dispatch, front, activate, leave } = useWindows();
    const frame = React.useRef<HTMLDivElement>(null);
    const [isLaunched] = React.useState(!state.served.includes(app));
    const [look] = React.useState(isLaunched ? undefined : state.looks[app]);
    const [hasZoom, setHasZoom] = React.useState(look?.isZoomed ?? false);
    const isPhone = useIsPhone();
    const isZoomed = hasZoom && !isPhone;
    const status = state.hidden[app] ?? 'open';
    const isOpen = status === 'open';
    const isFront = front === app && !state.sheet;
    const { size, nameId } = apps[app];

    useDockMotion(frame, { app, status, isLaunched });
    const rememberFocus = useWindowFocus(frame, { isFront, isLaunched });
    const { onPointerDown: grab, ...move } = useMove(isOpen && !isZoomed && !isPhone);

    React.useLayoutEffect(() => {
        if (frame.current && look) applyLook(frame.current, look);
    }, [look]);

    React.useEffect(() => {
        if (status !== 'closing') return undefined;
        const timer = window.setTimeout(() => dispatch({ type: 'gone', app }), EXIT_MS);
        return () => window.clearTimeout(timer);
    }, [status, app, dispatch]);

    const toggleZoom =
        'zoomable' in apps[app] && !isPhone
            ? () => {
                  if (frame.current) resizeFrom(frame.current, () => flushSync(() => setHasZoom((was) => !was)));
              }
            : undefined;

    const own = {
        app,
        isFront,
        href: state.hrefs[app],
        close: () => leave(app, 'closing'),
        minimise: () => leave(app, 'minimised'),
        toggleZoom,
        isZoomed,
    };

    return (
        <div
            ref={frame}
            role="dialog"
            aria-label={f({ id: nameId })}
            tabIndex={-1}
            data-testid="dialog"
            data-app={app}
            data-front={isFront}
            data-state={status}
            data-zoomed={isZoomed || undefined}
            // The Dock hides. A sheet over it does not change that.
            data-fullscreen={(isZoomed && isOpen && front === app) || undefined}
            className={clx(styles.window, styles[size])}
            style={
                {
                    zIndex: isOpen ? state.order.indexOf(app) + 1 : LEAVING_LAYER,
                    '--step': state.steps[app] ?? 0,
                } as React.CSSProperties
            }
            {...move}
            onPointerDown={(event) => {
                if (isOpen && !isFront) activate(app);
                grab(event);
            }}
            // What is inert does not get the wheel, and a window behind scrolls too.
            onWheel={isOpen && !isFront ? scrollUnder : undefined}
            onDoubleClick={(event) => {
                if (isOnTitleBar(event)) toggleZoom?.();
            }}
            onFocus={rememberFocus}
        >
            <div className={styles.inside} inert={!isFront || !isOpen}>
                <WindowContext.Provider value={own}>
                    <Boundary>{children}</Boundary>
                </WindowContext.Provider>
            </div>
        </div>
    );
};

/**
 * @description The window of an app: its frame, its place and what happens to it. It goes in the layout of
 * the segment, so it stays from one page of the app to another, and `WindowContent` draws what is inside.
 */
const Window = ({ app, children }: Props) => {
    const { state, dispatch, front } = useWindows();
    useFocusOnIcon(app, front);

    React.useLayoutEffect(() => {
        dispatch({ type: 'mount', app });
        return () => dispatch({ type: 'unmount', app });
    }, [app, dispatch]);

    return state.hidden[app] === 'closed' ? null : <Frame app={app}>{children}</Frame>;
};

export default Window;
