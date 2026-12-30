'use client';

import React from 'react';
import { useIntl } from 'react-intl';
import { BiX } from 'react-icons/bi';
import { BsBoxArrowUpRight } from 'react-icons/bs';
import { apps, type AppId } from '@/constants/apps';
import { useLocale, useNavigate, usePublicPath } from '@/navigation';
import { useWindows, WindowContext } from '@/context/windows';
import { clx } from '@/helpers';
import { withLocale, withoutLocale } from '@/helpers/locale';
import styles from './sheet.module.css';

type Props = {
    /** The app whose page it shows, which gives the name and the head. */
    app: AppId;
    /** Its public path, without language. */
    path: string;
    children: React.ReactNode;
};

/** The exit of `sheet.module.css`. */
const EXIT_MS = 160;

const pathOf = (href: string) => href.split(/[?#]/)[0] ?? '';

/** The focus is in something else that Escape closes: a menu, a folder of the Dock or the cookie banner. */
const isFocusElsewhere = (sheet: HTMLElement | null) =>
    document.activeElement !== document.body && !sheet?.contains(document.activeElement);

type OpenProps = Omit<Props, 'path'> & { href: string; isOpen: boolean };

const OpenSheet = ({ app, href, isOpen, children }: OpenProps) => {
    const { formatMessage: f } = useIntl();
    const { dispatch } = useWindows();
    const { back } = useNavigate();
    const sheet = React.useRef<HTMLDivElement>(null);
    const [isLeaving, setIsLeaving] = React.useState(false);
    const isShown = isOpen && !isLeaving;
    const title = f({ id: apps[app].nameId });

    React.useLayoutEffect(() => {
        if (!isOpen) return undefined;
        dispatch({ type: 'sheet', open: true });
        return () => dispatch({ type: 'sheet', open: false });
    }, [isOpen, dispatch]);

    React.useEffect(() => {
        if (isOpen) sheet.current?.focus({ preventScroll: true });
    }, [isOpen]);

    // Something else changed the page in the meantime.
    if (isLeaving && !isOpen) setIsLeaving(false);

    // Going back takes the sheet out of the page at once, so it leaves first.
    React.useEffect(() => {
        if (!isLeaving) return undefined;
        const timer = window.setTimeout(back, EXIT_MS);
        return () => window.clearTimeout(timer);
    }, [isLeaving, back]);

    const close = () => setIsLeaving(true);

    React.useEffect(() => {
        if (!isOpen) return undefined;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || isFocusElsewhere(sheet.current)) return;
            event.stopPropagation();
            setIsLeaving(true);
        };
        // While it goes down, before the cookie banner hears it: there it means "no".
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [isOpen]);

    return (
        <>
            <div className={styles.shade} data-state={isShown ? 'open' : 'closing'} />
            <div
                ref={sheet}
                role="dialog"
                aria-label={title}
                tabIndex={-1}
                inert={!isShown}
                data-testid="sheet"
                data-app={app}
                data-state={isShown ? 'open' : 'closing'}
                className={clx(styles.sheet, apps[app].size === 'document' ? styles.document : '')}
            >
                <div className={styles.bar}>
                    <button
                        type="button"
                        className={styles.close}
                        onClick={close}
                        data-testid="close"
                        aria-label={f({ id: 'controls.close' })}
                    >
                        <BiX aria-hidden="true" />
                    </button>
                    <span className={styles.title}>{title}</span>
                    {/* A full load on purpose: the same address gives the window. */}
                    <a className={styles.open} href={href}>
                        <BsBoxArrowUpRight aria-hidden="true" />
                        <span>{f({ id: 'sheet.open' })}</span>
                    </a>
                </div>
                <WindowContext.Provider value={{ app, isFront: isOpen, href, close, isZoomed: false }}>
                    {children}
                </WindowContext.Provider>
            </div>
        </>
    );
};

/** `window`: the app already has this page open, and its own window comes to front instead. */
type Phase = 'gone' | 'open' | 'closing' | 'window';

/**
 * @description A page over the windows, to answer or read it and go back. A slot keeps its last page in a client
 * navigation, so the sheet is there only while the address is its own.
 */
const Sheet = ({ app, path, children }: Props) => {
    const { state, statusOf } = useWindows();
    const locale = useLocale();
    const address = usePublicPath();
    // Kept while it goes away: what is inside reads it.
    const [ownAddress, setOwnAddress] = React.useState(address);
    const isHere = pathOf(address) === path;
    const [phase, setPhase] = React.useState<Phase>('gone');

    if (isHere && address !== ownAddress) setOwnAddress(address);
    if (isHere && (phase === 'gone' || phase === 'closing')) {
        const own = state.hrefs[app];
        const isInWindow = own !== undefined && statusOf(app) !== 'closed' && withoutLocale(pathOf(own)) === path;
        setPhase(isInWindow ? 'window' : 'open');
    }
    if (!isHere && phase === 'open') setPhase('closing');
    if (!isHere && phase === 'window') setPhase('gone');

    React.useEffect(() => {
        if (phase !== 'closing') return undefined;
        const timer = window.setTimeout(() => setPhase('gone'), EXIT_MS);
        return () => window.clearTimeout(timer);
    }, [phase]);

    if (phase === 'gone' || phase === 'window') return null;
    return (
        <OpenSheet app={app} href={withLocale(ownAddress, locale)} isOpen={phase === 'open'}>
            {children}
        </OpenSheet>
    );
};

export default Sheet;
