import React from 'react';
import { useParams, usePathname, useRouter, useSelectedLayoutSegments } from 'next/navigation';
import { act, fireEvent, render, screen, waitFor } from '@/test';
import ControlButtons from '@/components/ControlButtons';
import Dock from '@/components/Dock';
import Window from '@/components/Window';
import { appOf, type AppId } from '@/constants/apps';
import { RouteProvider, useRoute } from '@/navigation';
import { initialState, reducer, useWindow, useWindows, WindowsProvider, type WindowsAction } from '../windows';

type MockLinkProps = React.PropsWithChildren<{
    href: string;
    className?: string;
    'data-dock-app'?: string;
    'aria-label'?: string;
    'aria-current'?: 'page';
    onClick?: React.MouseEventHandler;
    onNavigate: (event: { preventDefault: () => void }) => void;
}>;

jest.mock('next/link', () => ({
    __esModule: true,
    useLinkStatus: () => ({ pending: false }),
    default: ({ children, href, onClick, onNavigate, ...props }: MockLinkProps) => (
        <a
            href={href}
            className={props.className}
            aria-label={props['aria-label']}
            aria-current={props['aria-current']}
            data-dock-app={props['data-dock-app']}
            onClick={(event) => {
                onClick?.(event);
                if (event.defaultPrevented) return;
                event.preventDefault();
                let isPrevented = false;
                onNavigate({ preventDefault: () => (isPrevented = true) });
                if (!isPrevented) mockGo(href);
            }}
        >
            {children}
        </a>
    ),
}));

/** The router, as far as the desktop knows it: the segments, the history and the slots that stay. */
let mockGo: (href: string) => void;
let segments: string[] = [];
const SLOTS: Record<string, AppId> = {
    settings: 'settings',
    comments: 'terminal',
    bitcoin: 'bitcoin',
    survey: 'survey',
};
const slotOf = (path: string): AppId => SLOTS[path.split('/').at(-1) ?? ''] ?? 'home';

const Inside = ({ app }: { app: AppId }) => {
    const own = useWindow();
    return (
        <>
            <ControlButtons />
            <button type="button">{`button of ${app}`}</button>
            <p>{`${app} is at ${own?.href}`}</p>
        </>
    );
};

const Status = () => {
    const { front, state } = useWindows();
    const app = appOf(useRoute());
    return <output data-app={app}>{`${front}: ${state.order.join(' ')}`}</output>;
};

const Site = () => {
    const [slots, setSlots] = React.useState<AppId[]>([slotOf(window.location.pathname)]);

    React.useEffect(() => {
        const arrive = () => {
            const [, ...parts] = window.location.pathname.replace(/^\/es\b/, '').split('/');
            segments = parts.filter(Boolean);
            const app = slotOf(window.location.pathname);
            setSlots((was) => (was.includes(app) ? [...was] : [...was, app]));
        };
        mockGo = (href) =>
            act(() => {
                window.history.pushState({ __NA: true }, '', href);
                arrive();
            });
        window.addEventListener('popstate', arrive);
        return () => window.removeEventListener('popstate', arrive);
    }, []);

    return (
        <RouteProvider>
            <WindowsProvider>
                {slots.map((app) => (
                    <Window key={app} app={app}>
                        <Inside app={app} />
                    </Window>
                ))}
                <Dock />
                <Status />
            </WindowsProvider>
        </RouteProvider>
    );
};

// The mock always gives the same router.
const { push } = (useRouter as jest.Mock)() as { push: jest.Mock };

const visit = (path: string, state: object = {}) => {
    window.history.replaceState({ __NA: true, ...state }, '', path);
    segments = path.split(/[/?#]/).filter((part) => part && part !== 'es');
    (useSelectedLayoutSegments as jest.Mock).mockImplementation(() => segments);
    (usePathname as jest.Mock).mockImplementation(() => window.location.pathname);
    (useParams as jest.Mock).mockReturnValue({ lang: path.startsWith('/es') ? 'es' : 'en' });
    push.mockClear();
    push.mockImplementation((href: string) => mockGo(href));
    render(<Site />);
};

const icon = (id: string) => {
    const link = screen.getByTestId(id).querySelector('a');
    if (!link) throw new Error(`${id} is not in the Dock`);
    return link;
};
const frame = (app: AppId) => document.querySelector<HTMLElement>(`[role=dialog][data-app=${app}]`);
const press = (app: AppId, id: 'close' | 'minimise') => {
    const button = frame(app)?.querySelector(`[data-testid=${id}]`);
    if (!button) throw new Error(`${app} is not on screen`);
    fireEvent.click(button);
};
const status = () => document.querySelector('output')?.textContent;
const address = () => window.location.pathname + window.location.search + window.location.hash;
const back = () =>
    act(async () => {
        await new Promise((resolve) => {
            window.addEventListener('popstate', resolve, { once: true });
            window.history.back();
        });
    });

// The first arrival happens once per document, so this is the first test of the file.
it('opens only the window of the URL after a reload (I7)', () => {
    visit('/settings', { windows: { order: ['home', 'settings'], hidden: { settings: 'closed' } } });

    expect(status()).toBe('settings: settings');
    expect(frame('settings')).toHaveAttribute('data-front', 'true');
});

describe('the reducer', () => {
    const after = (first: AppId, ...actions: WindowsAction[]) => actions.reduce(reducer, initialState(first));
    const mounted = (...apps: AppId[]) => apps.map((app) => ({ type: 'mount', app }) as const);

    it('keeps each app once, and a new one at the back (I1)', () => {
        expect(after('home', ...mounted('home', 'settings', 'settings')).order).toEqual(['settings', 'home']);
    });

    it('forgets the app that leaves (I1)', () => {
        const state = after(
            'home',
            ...mounted('settings'),
            { type: 'show', app: 'settings' },
            { type: 'hide', app: 'settings', how: 'minimised', toDesktop: false },
            { type: 'unmount', app: 'settings' },
            { type: 'settle' },
        );

        expect(state).toMatchObject({ order: ['home'], hidden: {} });
        expect(state.steps).not.toHaveProperty('settings');
    });

    it('keeps the place of a window that React takes out and back', () => {
        const before = after('home', ...mounted('settings'), { type: 'show', app: 'settings' });
        const state = [{ type: 'unmount', app: 'settings' } as const, ...mounted('settings')].reduce(reducer, before);

        expect(state).toEqual(before);
    });

    it('starts with the windows of the other language, and drops the ones whose page did not come', () => {
        const carried = {
            order: ['blog', 'bitcoin', 'terminal', 'settings'] as AppId[],
            hidden: { terminal: 'minimised' } as const,
            hrefs: { bitcoin: '/es/bitcoin' },
            steps: { blog: 0, bitcoin: 1, terminal: 2, settings: 3 },
            looks: {},
        };
        const first = initialState('settings', carried);
        expect(first).toMatchObject({ order: carried.order, hidden: carried.hidden, steps: carried.steps });

        const state = [
            ...mounted('terminal', 'bitcoin', 'settings'),
            { type: 'arrive', app: 'settings', href: '/es/settings' } as const,
        ].reduce(reducer, first);

        expect(state.order).toEqual(['bitcoin', 'terminal', 'settings']);
        expect(state.hidden).toEqual({ terminal: 'minimised' });
        expect(state.steps).toEqual({ bitcoin: 1, terminal: 2, settings: 3 });
        expect(state.served).toEqual([]);
    });

    it('puts each new window one step further, and keeps the step while it runs (I5)', () => {
        const apps = ['home', 'settings', 'terminal', 'bitcoin', 'legal', 'survey'] as const;
        const all = apps.flatMap((app): WindowsAction[] => [
            { type: 'mount', app },
            { type: 'arrive', app, href: '/' },
        ]);
        const state = after('home', ...all);

        expect(apps.map((app) => state.steps[app])).toEqual([0, 1, 2, 3, 4, 0]);
        expect(reducer(state, { type: 'show', app: 'terminal' }).steps).toEqual(state.steps);
    });

    it('gives a window that was closed a new step', () => {
        const state = after(
            'home',
            { type: 'arrive', app: 'home', href: '/' },
            ...mounted('settings'),
            { type: 'arrive', app: 'settings', href: '/settings' },
            { type: 'hide', app: 'home', how: 'closing', toDesktop: false },
            { type: 'gone', app: 'home' },
            { type: 'arrive', app: 'home', href: '/' },
        );

        expect(state.steps).toEqual({ home: 2, settings: 1 });
    });

    it('does not close a window that came back while it was closing', () => {
        const state = after(
            'home',
            { type: 'hide', app: 'home', how: 'closing', toDesktop: false },
            { type: 'show', app: 'home' },
            { type: 'gone', app: 'home' },
        );

        expect(state.hidden).toEqual({});
    });

    it('leaves the home closed when the last window sends there, unless the Dock asked for it', () => {
        const last: WindowsAction[] = [
            { type: 'hide', app: 'settings', how: 'closing', toDesktop: true },
            { type: 'gone', app: 'settings' },
        ];
        const arrival: WindowsAction[] = [
            { type: 'mount', app: 'home' },
            { type: 'arrive', app: 'home', href: '/' },
        ];

        expect(after('settings', ...last, ...arrival)).toMatchObject({
            hidden: { settings: 'closed', home: 'closed' },
            toDesktop: false,
        });
        expect(after('settings', ...last, { type: 'launch' }, ...arrival).hidden).toEqual({ settings: 'closed' });
    });

    it('goes back to the windows of an entry, only with the apps that are there', () => {
        const state = after(
            'home',
            ...mounted('settings', 'terminal'),
            { type: 'arrive', app: 'terminal', href: '/comments' },
            {
                type: 'arrive',
                app: 'home',
                href: '/',
                saved: { order: ['settings', 'legal', 'home'], hidden: { settings: 'minimised' }, hrefs: {} },
            },
        );

        expect(state.order).toEqual(['terminal', 'settings', 'home']);
        expect(state.hidden).toEqual({ settings: 'minimised', terminal: 'closed' });
        expect(state.steps).toMatchObject({ home: 0 });
    });

    it('does not trust an entry without the app of its own page', () => {
        const state = after('home', {
            type: 'arrive',
            app: 'home',
            href: '/',
            saved: { order: ['settings'], hidden: {}, hrefs: {} },
        });

        expect(state).toMatchObject({ order: ['home'], hidden: {} });
    });

    it('leaves the windows as they are when a page opens in a sheet', () => {
        const before = after('home', { type: 'arrive', app: 'home', href: '/' });
        const state = [
            { type: 'sheet', open: true } as const,
            { type: 'arrive', app: 'survey', href: '/survey' } as const,
            { type: 'visit', app: 'survey', href: '/survey' } as const,
        ].reduce(reducer, before);

        expect(state).toEqual({ ...before, sheet: true });
    });
});

describe('the Dock', () => {
    it('opens an app on top of the others', () => {
        visit('/');
        fireEvent.click(icon('settings'));

        expect(address()).toBe('/settings');
        expect(status()).toBe('settings: home settings');
        expect(icon('home')).toHaveAccessibleName('dock.state.open');
        expect(icon('home')).not.toHaveAttribute('aria-current');
        expect(icon('settings')).toHaveAttribute('aria-current', 'page');
    });

    it('raises an app that is running, at its last address', () => {
        visit('/bitcoin#technical');
        fireEvent.click(icon('settings'));
        fireEvent.click(icon('bitcoin'));

        expect(address()).toBe('/bitcoin#technical');
        expect(status()).toBe('bitcoin: settings bitcoin');
    });

    it('minimises the app in front, and gives its place to the next one', () => {
        visit('/');
        fireEvent.click(icon('settings'));
        fireEvent.click(icon('settings'));

        expect(address()).toBe('/');
        expect(status()).toBe('home: settings home');
        expect(frame('settings')).toHaveAttribute('data-state', 'minimised');
    });

    it('takes a double click as one', () => {
        visit('/');
        fireEvent.click(icon('settings'));
        fireEvent.click(icon('settings'), { detail: 2 });

        expect(address()).toBe('/settings');
    });
});

describe('a window', () => {
    it('comes to the front when it is pressed, and its controls do not answer', () => {
        visit('/');
        fireEvent.click(icon('settings'));
        const home = frame('home');
        expect(home?.firstElementChild).toHaveAttribute('inert');
        fireEvent.pointerDown(home as HTMLElement);

        expect(address()).toBe('/');
        expect(status()).toBe('home: settings home');
        expect(home?.firstElementChild).not.toHaveAttribute('inert');
    });

    it('gives its place to the next one when it closes', async () => {
        visit('/');
        fireEvent.click(icon('settings'));
        press('settings', 'close');

        expect(frame('settings')).toHaveAttribute('data-state', 'closing');
        expect(address()).toBe('/');
        expect(status()).toMatch(/^home/);
        // I4
        await waitFor(() => expect(frame('settings')).toBeNull());
    });

    it('leaves the empty desktop when it is the last to close', () => {
        visit('/es/settings');
        press('settings', 'close');

        expect(address()).toBe('/es');
        expect(status()).toMatch(/^null/);
        expect(frame('home')).toBeNull();
        expect(document.title).toBe('Xabier Lameiro');
        expect(icon('settings')).toHaveFocus();

        fireEvent.click(icon('home'));
        expect(status()).toMatch(/^home/);
    });

    it('closes the home, as the last one, without going anywhere', () => {
        visit('/');
        press('home', 'close');

        expect(push).not.toHaveBeenCalled();
        expect(status()).toBe('null: home');
    });

    it('keeps its content while it is minimised (I4)', () => {
        visit('/');
        fireEvent.click(icon('settings'));
        const content = screen.getByText('button of settings');
        press('settings', 'minimise');

        expect(address()).toBe('/');
        expect(frame('settings')).toHaveAttribute('data-state', 'minimised');
        expect(icon('settings')).toHaveAccessibleName('dock.state.minimised');

        fireEvent.click(icon('settings'));
        expect(address()).toBe('/settings');
        expect(screen.getByText('button of settings')).toBe(content);
    });

    it('stays at its address when the last one is minimised', () => {
        visit('/settings');
        press('settings', 'minimise');

        expect(address()).toBe('/settings');
        expect(status()).toBe('null: settings');
        expect(icon('settings')).toHaveFocus();
    });

    it('knows its own address, also behind another', () => {
        visit('/bitcoin');
        act(() => {
            window.history.pushState(null, '', '#technical');
            window.dispatchEvent(new HashChangeEvent('hashchange'));
        });
        fireEvent.click(icon('settings'));

        expect(screen.getByText('bitcoin is at /bitcoin#technical')).toBeInTheDocument();
        expect(screen.getByText('settings is at /settings')).toBeInTheDocument();
    });

    it('goes back to the focus it had', () => {
        visit('/');
        screen.getByText('button of home').focus();
        fireEvent.click(icon('settings'));
        expect(frame('settings')).toHaveFocus();
        fireEvent.click(icon('home'));

        expect(screen.getByText('button of home')).toHaveFocus();
    });
});

describe('the history', () => {
    it('brings back the windows of each entry, also a closed one', async () => {
        visit('/');
        fireEvent.click(icon('settings'));
        fireEvent.click(icon('terminal'));
        press('terminal', 'close');
        await waitFor(() => expect(frame('terminal')).toBeNull());
        expect(address()).toBe('/settings');

        await back();
        expect(address()).toBe('/comments');
        expect(status()).toBe('terminal: home settings terminal');
        await back();
        expect(status()).toMatch(/^settings/);
        expect(frame('terminal')).toBeNull();
    });

    it('does not write in an entry that Next does not know', () => {
        visit('/');
        window.history.pushState(null, '', '/#anchor');
        fireEvent.pointerDown(document.body);

        expect(window.history.state).toBeNull();
    });
});

it('asks for its provider', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<Dock />)).toThrow('useWindows must be used within a WindowsProvider');
    jest.restoreAllMocks();
});
