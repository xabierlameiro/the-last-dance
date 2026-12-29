import { act, render, screen } from '@/test';
import { useSelectedLayoutSegments } from 'next/navigation';
import Dock from '../';
import { useWindows, WindowsProvider, type WindowsAction } from '@/context/windows';
import { RouteProvider } from '@/navigation';

/** Lets a test move the windows of the desktop. */
const dispatch = jest.fn<void, [WindowsAction]>();
const Windows = () => {
    dispatch.mockImplementation(useWindows().dispatch);
    return null;
};

const renderAt = (path: string) => {
    (useSelectedLayoutSegments as jest.Mock).mockReturnValue(path.split('/').filter(Boolean));
    return render(
        <RouteProvider>
            <WindowsProvider>
                <Windows />
                <Dock />
            </WindowsProvider>
        </RouteProvider>,
    );
};

const linkOf = (testId: string) => screen.getByTestId(testId).querySelector('a');
const waiting = () => screen.getByTestId('dock').querySelectorAll('[data-waiting]');

describe('Dock component', () => {
    it('Should render the Dock and mark the app of the open page', () => {
        render(
            <WindowsProvider>
                <Dock />
            </WindowsProvider>,
        );
        expect(screen.getByTestId('dock')).toBeInTheDocument();
        expect(screen.getByTestId('home')).toHaveClass('running');
        expect(screen.getByTestId('dock').querySelectorAll('.running')).toHaveLength(1);
        const link = screen.getByRole('link', { name: 'dock.state.open' });
        expect(link).toHaveAttribute('aria-current', 'page');
        expect(link).toHaveAttribute('data-dock-app', 'home');
    });

    /*
     * SDD-015: the last slot is a folder, and the tools live inside it. Seven slots of 44px are what
     * fits at 320px.
     */
    it('lists the Tools folder as the seventh app, with the tools as links in the markup', () => {
        render(
            <WindowsProvider>
                <Dock />
            </WindowsProvider>,
        );
        const items = screen.getByTestId('dock').querySelectorAll(':scope > ul > li');
        expect(items).toHaveLength(7);
        expect(items[6]).toHaveAttribute('data-testid', 'tools');
        expect(screen.getByRole('link', { name: 'dock.bitcoin' })).toHaveAttribute('href', '/bitcoin');
        // Rendered whether or not the panel is open: this is how a crawler reaches both pages.
        expect(screen.getByRole('link', { name: 'dock.nextLeak', hidden: true })).toHaveAttribute('href', '/next-leak');
        expect(screen.getByRole('link', { name: 'dock.nextCoverage', hidden: true })).toHaveAttribute(
            'href',
            '/next-coverage',
        );
    });

    // The short label is for touch screens only; assistive tech keeps hearing the full name.
    it('keeps the full name as the accessible name where a short label is shown', () => {
        render(
            <WindowsProvider>
                <Dock />
            </WindowsProvider>,
        );
        const legal = screen.getByRole('link', { name: 'dock.legal' });
        expect(legal.querySelector('[aria-hidden="true"]')).toHaveTextContent('dock.legal.short');
        expect(screen.getByRole('link', { name: 'dock.settings' })).toBeInTheDocument();
    });

    it('marks every app with a window, and only the front one as current', () => {
        renderAt('/settings');
        act(() => {
            dispatch({ type: 'mount', app: 'bitcoin' });
            dispatch({ type: 'mount', app: 'terminal' });
            dispatch({ type: 'hide', app: 'terminal', how: 'minimised', toDesktop: false });
        });

        expect(screen.getByTestId('dock').querySelectorAll('[aria-current]')).toHaveLength(1);
        expect(linkOf('settings')).toHaveAttribute('aria-current', 'page');
        expect(linkOf('bitcoin')).toHaveAccessibleName('dock.state.open');
        expect(linkOf('terminal')).toHaveAccessibleName('dock.state.minimised');
        ['settings', 'bitcoin', 'terminal'].forEach((app) => expect(screen.getByTestId(app)).toHaveClass('running'));
        expect(screen.getByTestId('home')).not.toHaveClass('running');
        expect(linkOf('home')).toHaveAccessibleName('dock.home');
    });

    it('forgets an app when its window closes', () => {
        renderAt('/settings');
        act(() => dispatch({ type: 'hide', app: 'settings', how: 'closing', toDesktop: true }));
        expect(screen.getByTestId('dock').querySelectorAll('.running, [aria-current]')).toHaveLength(0);
    });

    // `/blog` answers with a redirect, so its window comes with the second page.
    it('waits for Notes until it has a window', () => {
        const icon = HTMLElement.prototype as Partial<HTMLElement>;
        icon.animate = jest.fn().mockReturnValue({ cancel: jest.fn() });
        window.matchMedia = jest.fn().mockReturnValue({ matches: false });

        renderAt('/blog');
        expect(waiting()).toHaveLength(1);
        expect(linkOf('blog')).toContainElement(waiting()[0] as HTMLElement);
    });

    it('waits for nothing once the page is there', () => {
        renderAt('/blog/nextjs/some-post');
        expect(waiting()).toHaveLength(0);
    });
});
