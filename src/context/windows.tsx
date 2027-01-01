'use client';

import React from 'react';
import { useSelectedLayoutSegments } from 'next/navigation';
import { appOf, appOfLink, type AppId } from '@/constants/apps';
import { siteName } from '@/constants/site';
import { lookOf, type Look } from '@/components/Window/look';
import { withLocale, withoutLocale } from '@/helpers/locale';
import { translatedPost } from '@/helpers/postTranslations';
import useIsPhone from '@/hooks/useIsPhone';
import { currentHref, useLocale, useNavigate, usePublicPath, useRoute } from '@/navigation';

/**
 * The windows of the desktop. Each app is a slot of the router and the window in front is the page of the
 * address bar, so what is in front only changes with a navigation. The rest of the state is what the router
 * does not know: the order of the windows and which ones are hidden.
 */

export type Hidden = 'minimised' | 'closing' | 'closed';
/** What each history entry keeps. The order goes from back to front. */
type Saved = {
    order: AppId[];
    hidden: Partial<Record<AppId, Hidden>>;
    /** The last public URL of each app, with its query and hash. */
    hrefs: Partial<Record<AppId, string>>;
};

export type WindowsState = Saved & {
    /** The place of each window in the cascade, from 0 to 4. */
    steps: Partial<Record<AppId, number>>;
    /**
     * The one that came with the HTML, until the page hydrates, or all of them after a change of language: they
     * neither launch nor take the focus.
     */
    served: AppId[];
    /** What to put back in the windows of another language. */
    looks: Partial<Record<AppId, Look>>;
    /** The ones without a slot: it has gone, or has not come yet. React also takes it out and back in development. */
    awaited: AppId[];
    /** The next arrival at the home shows the empty desktop. */
    toDesktop: boolean;
    sheet: boolean;
};

export type WindowsAction =
    | { type: 'mount' | 'unmount' | 'show' | 'gone'; app: AppId }
    /** The slots are as they will be. */
    | { type: 'settle' }
    | { type: 'arrive'; app: AppId; href: string; saved?: Saved }
    | { type: 'visit'; app: AppId; href: string }
    | { type: 'hide'; app: AppId; how: 'minimised' | 'closing'; toDesktop: boolean }
    /** A link of the Dock is about to navigate. */
    | { type: 'launch' }
    | { type: 'sheet'; open: boolean };

const CASCADE_STEPS = 5;

const without = <T,>(record: Partial<Record<AppId, T>>, app: AppId): Partial<Record<AppId, T>> => {
    const rest = { ...record };
    delete rest[app];
    return rest;
};

type Shown = Pick<Saved, 'order' | 'hidden'> & { awaited?: AppId[] };

const visible = ({ order, hidden, awaited }: Shown): AppId[] =>
    order.filter((app) => !hidden[app] && !awaited?.includes(app));

/** The windows that go to another language. */
export type Carried = Pick<WindowsState, 'order' | 'hidden' | 'hrefs' | 'steps' | 'looks'>;

const NOTHING: Carried = { order: [], hidden: {}, hrefs: {}, steps: {}, looks: {} };

export const initialState = (app: AppId, carried = NOTHING): WindowsState => ({
    ...carried,
    order: [...carried.order.filter((id) => id !== app), app],
    served: [...carried.order, app],
    awaited: carried.order.filter((id) => id !== app),
    toDesktop: false,
    sheet: false,
});

const show = (state: WindowsState, app: AppId): WindowsState => {
    const isOpening = state.hidden[app] === 'closed' || state.steps[app] === undefined;
    const under = visible(state).findLast((id) => id !== app);
    const step = under ? ((state.steps[under] ?? 0) + 1) % CASCADE_STEPS : 0;
    return {
        ...state,
        order: [...state.order.filter((id) => id !== app), app],
        hidden: without(state.hidden, app),
        steps: isOpening ? { ...state.steps, [app]: step } : state.steps,
        toDesktop: false,
    };
};

/** As that entry was. A window it did not have is one opened later. */
const restore = (state: WindowsState, saved: Saved): WindowsState => {
    const later = state.order.filter((id) => !saved.order.includes(id));
    const order = [...later, ...saved.order.filter((id) => state.order.includes(id))];
    const hidden: Saved['hidden'] = {
        ...saved.hidden,
        ...Object.fromEntries(later.map((id) => [id, 'closed'])),
    };
    const places = visible({ order, hidden }).map((id, index) => [id, index % CASCADE_STEPS]);
    return {
        ...state,
        order,
        hidden,
        // A change of language starts again without them.
        hrefs: { ...saved.hrefs, ...state.hrefs },
        steps: { ...Object.fromEntries(places), ...state.steps },
        toDesktop: false,
    };
};

const drop = (state: WindowsState, app: AppId): WindowsState => ({
    ...state,
    order: state.order.filter((id) => id !== app),
    hidden: without(state.hidden, app),
    steps: without(state.steps, app),
});

/** Without the windows that have no slot. */
const settle = (state: WindowsState): WindowsState =>
    state.awaited.length ? { ...state.awaited.reduce(drop, state), awaited: [] } : state;

const arrive = (
    before: WindowsState,
    { app, href, saved }: Extract<WindowsAction, { type: 'arrive' }>,
): WindowsState => {
    // The slots come before the page.
    const state = settle(before);
    // The page is in the sheet, and the windows stay as they are behind it.
    if (state.sheet) return { ...state, toDesktop: false };

    const next = { ...state, served: [], hrefs: { ...state.hrefs, [app]: href } };
    if (saved?.order.includes(app)) return restore(next, saved);
    if (state.toDesktop) {
        return { ...next, toDesktop: false, hidden: { ...state.hidden, [app]: state.hidden[app] ?? 'closed' } };
    }
    return show(next, app);
};

export const reducer = (state: WindowsState, action: WindowsAction): WindowsState => {
    switch (action.type) {
        case 'mount':
            if (state.order.includes(action.app)) {
                return { ...state, awaited: state.awaited.filter((id) => id !== action.app) };
            }
            return { ...state, order: [action.app, ...state.order] };
        case 'unmount':
            return { ...state, awaited: [...state.awaited, action.app] };
        case 'settle':
            return settle(state);
        case 'show':
            return show(state, action.app);
        case 'arrive':
            return arrive(state, action);
        case 'visit':
            return state.sheet ? state : { ...state, hrefs: { ...state.hrefs, [action.app]: action.href } };
        case 'hide':
            return {
                ...state,
                hidden: { ...state.hidden, [action.app]: action.how },
                toDesktop: action.toDesktop,
            };
        case 'gone':
            // It may have come back before it finished closing.
            return state.hidden[action.app] === 'closing'
                ? { ...state, hidden: { ...state.hidden, [action.app]: 'closed' } }
                : state;
        case 'launch':
            return { ...state, toDesktop: false };
        case 'sheet':
            return { ...state, sheet: action.open };
    }
};

type Windows = {
    state: WindowsState;
    dispatch: React.Dispatch<WindowsAction>;
    front: AppId | null;
    statusOf: (app: AppId) => 'open' | 'minimised' | 'closed';
    /** True when it only had to raise the window. False: let the link navigate. */
    activate: (app: AppId) => boolean;
    /** What an icon of the Dock does: as `activate`, and with the window in front it minimises it. */
    toggle: (app: AppId) => boolean;
    /** Hides a window and goes to the page of the next one. */
    leave: (app: AppId, how: 'minimised' | 'closing') => void;
    /**
     * Goes to a page in another language, with the windows that are open or minimised. False when the visitor
     * went somewhere else before it was ready.
     */
    changeLanguage: (locale: string, path: string) => Promise<boolean>;
};

const WindowsContext = React.createContext<Windows | null>(null);

/**
 * A reload keeps the history entry, whose other windows are not in the HTML. Out of the component because a
 * change of language mounts it again.
 */
let isFirstArrival = true;

const pagePathOf = (href = ''): string => withoutLocale(href.split(/[?#]/)[0] ?? '');

/** From the desktop of a language to the next one, which mounts again. */
let carried: (Carried & { locale: string }) | undefined;

/**
 * An error has no page to ask for. Next opens the survey in the sheet when it comes from another page, and it
 * would cover the rest.
 */
const STAY_BEHIND: AppId[] = ['error', 'survey'];

const translated = (app: AppId, href: string, from: string, to: string): string | undefined =>
    app === 'blog' ? translatedPost(from, href, to) : withLocale(withoutLocale(href), to);

/** Notes goes first: from the page of next-leak, Next would open its post in the sheet. */
const notesFirst = (a: AppId, b: AppId): number => Number(b === 'blog') - Number(a === 'blog');

const savedWindows = (): Saved | undefined => {
    const wasFirst = isFirstArrival;
    isFirstArrival = false;
    return wasFirst ? undefined : window.history.state?.windows;
};

/** Without the mark of Next, going back to an entry with a state would load the whole page. */
const isNextEntry = (): boolean => Boolean(window.history.state?.__NA);

/** Keeps the windows in the history entry, once they match its URL. */
const useSavedWindows = ({ order, hidden, hrefs, toDesktop, sheet }: WindowsState, path: string, app?: AppId) => {
    const front = visible({ order, hidden }).at(-1);

    React.useEffect(() => {
        if (!app || sheet || toDesktop) return;
        const isSettled = front ? front === app : hidden[app] !== undefined;
        if (!isSettled || !isNextEntry()) return;
        // Going back right after closing a window, the entry is already the previous one and the page is not yet.
        if (pagePathOf(window.location.pathname) !== pagePathOf(path)) return;

        const kept = Object.entries(hidden).map(([id, how]) => [id, how === 'closing' ? 'closed' : how]);
        window.history.replaceState(
            { ...window.history.state, windows: { order, hidden: Object.fromEntries(kept), hrefs } },
            '',
        );
    }, [app, path, front, order, hidden, hrefs, toDesktop, sheet]);
};

export const WindowsProvider = ({ children }: { children: React.ReactNode }) => {
    const page = appOf(useRoute());
    const address = (useSelectedLayoutSegments() ?? []).join('/');
    const path = usePublicPath();
    const navigate = useNavigate();
    const isPhone = useIsPhone();
    const locale = useLocale();
    const [state, dispatch] = React.useReducer(reducer, page ?? 'error', (first) =>
        initialState(first, carried?.locale === locale ? carried : undefined),
    );
    const { order, hidden, hrefs } = state;
    const front = visible(state).at(-1) ?? null;
    // Where a sheet can catch the link the route stays on the page below. When a window already has the page there
    // is no sheet, and that window is the one that arrives. Nothing catches the home.
    const named = appOfLink(pagePathOf(path));
    const isCaught = page && named && named !== 'home' && pagePathOf(hrefs[named]) === pagePathOf(path);
    const app = isCaught ? named : page;

    React.useLayoutEffect(() => {
        if (app) dispatch({ type: 'arrive', app, href: currentHref(), saved: savedWindows() });
    }, [address, app]);

    React.useEffect(() => {
        if (!app) return undefined;
        const visit = () => dispatch({ type: 'visit', app, href: currentHref() });
        const entry = window.history.state;
        const onHashChange = () => {
            // Next only goes back to the entries it knows. Not left to Next, which writes the address later, over
            // the next hash when they come fast.
            if (!isNextEntry()) window.history.replaceState(entry, '', window.location.href);
            visit();
        };
        // The query is not in the segments.
        visit();
        window.addEventListener('hashchange', onHashChange);
        return () => window.removeEventListener('hashchange', onHashChange);
    }, [app, path]);

    useSavedWindows(state, path, app);

    React.useEffect(() => {
        if (state.awaited.length) dispatch({ type: 'settle' });
    }, [state.awaited]);

    React.useEffect(() => {
        carried = undefined;
    }, []);

    const goTo = (id: AppId) => {
        const href = hrefs[id];
        if (href) navigate.push(href);
    };

    const activate: Windows['activate'] = (id) => {
        const isClosed = hidden[id] === 'closing' || hidden[id] === 'closed';
        const isOwnPage = id === app && !state.sheet;
        if (!order.includes(id) || (isClosed && !isOwnPage)) {
            dispatch({ type: 'launch' });
            return false;
        }
        dispatch({ type: 'show', app: id });
        goTo(id);
        return true;
    };

    const leave: Windows['leave'] = (id, how) => {
        const next = visible(state).findLast((other) => other !== id);
        const toDesktop = !next && how === 'closing' && app !== 'home';
        dispatch({ type: 'hide', app: id, how, toDesktop });
        if (next) goTo(next);
        else if (toDesktop) navigate.push('/');
    };

    const changeLanguage: Windows['changeLanguage'] = (to, path) => {
        const target = withLocale(path, to);
        const own = appOfLink(path) ?? app;
        const next: Saved['hrefs'] = {};
        for (const id of order) {
            const isGone = hidden[id] === 'closing' || hidden[id] === 'closed';
            const href = hrefs[id] && translated(id, hrefs[id], locale, to);
            if (id !== own && !isGone && href && !STAY_BEHIND.includes(id)) next[id] = href;
        }
        const others = order.filter((id) => next[id]);
        // Without the hash, which the window reads from its own address.
        const pages = [...others].sort(notesFirst).map((id) => next[id]?.split('#')[0] ?? '');

        return navigate.pushAll([...pages, target], () => {
            const kept = own ? [...others, own] : others;
            carried = {
                locale: to,
                order: kept,
                hidden: Object.fromEntries(others.flatMap((id) => (hidden[id] ? [[id, hidden[id]]] : []))),
                hrefs: next,
                steps: state.steps,
                looks: Object.fromEntries(kept.map((id) => [id, lookOf(id)])),
            };
        });
    };

    const value: Windows = {
        state,
        dispatch,
        front,
        activate,
        leave,
        changeLanguage,
        toggle: (id) => {
            // On a phone there is nothing under the window to go back to.
            if (id !== front || state.sheet || isPhone) return activate(id);
            leave(id, 'minimised');
            return true;
        },
        statusOf: (id) => {
            const how = hidden[id] ?? 'open';
            return order.includes(id) && (how === 'open' || how === 'minimised') ? how : 'closed';
        },
    };

    return (
        <WindowsContext.Provider value={value}>
            {!front && <title>{siteName}</title>}
            {children}
        </WindowsContext.Provider>
    );
};

export const useWindows = (): Windows => {
    const context = React.useContext(WindowsContext);
    if (!context) throw new Error('useWindows must be used within a WindowsProvider');
    return context;
};

type OwnWindow = {
    app: AppId;
    isFront: boolean;
    /** The public URL of its page, with the language, the query and the hash. Undefined on the server. */
    href: string | undefined;
    close: () => void;
    minimise?: () => void;
    toggleZoom?: () => void;
    isZoomed: boolean;
};

export const WindowContext = React.createContext<OwnWindow | null>(null);

/** The window or the sheet around, or null outside them. */
export const useWindow = (): OwnWindow | null => React.useContext(WindowContext);
