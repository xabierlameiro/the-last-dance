import { act, fireEvent, inWindow, render, screen } from '@/test';
import ControlButtons from '@/components/ControlButtons';
import SEO from '@/components/SEO';
import { WindowsProvider } from '@/context/windows';
import { RouteProvider } from '@/navigation';
import Window from '..';
import WindowContent from '../Content';
import WindowNotice from '../Notice';
import SlotBoundary from '../SlotBoundary';

const dialog = () => screen.getByRole('dialog');
const metaRobots = () => document.head.querySelector('meta[name="robots"]')?.getAttribute('content');

describe('the frame', () => {
    it('is a dialog with the name of its app, that does not claim to be modal', () => {
        render(inWindow('settings', <p>Panel</p>));

        expect(dialog()).toHaveAccessibleName('settings.breadcrumb');
        expect(dialog()).not.toHaveAttribute('aria-modal');
        expect(dialog()).toHaveClass('window', 'regular');
        expect(dialog()).toHaveTextContent('Panel');
    });

    it('does not take the focus when it came with the HTML', () => {
        render(inWindow('settings', <button type="button">Go</button>));

        expect(document.body).toHaveFocus();
    });

    it('zooms from the button and from the title bar, and comes back', () => {
        render(inWindow('legal', <ControlButtons />));
        fireEvent.click(screen.getByRole('button', { name: 'controls.maximise' }));
        expect(dialog()).toHaveAttribute('data-zoomed', 'true');

        fireEvent.doubleClick(dialog(), { clientY: 200 });
        expect(dialog()).toHaveAttribute('data-zoomed');
        fireEvent.doubleClick(dialog(), { clientY: 10 });
        expect(dialog()).not.toHaveAttribute('data-zoomed');
    });

    it('does not zoom an app that has nothing to show with it', () => {
        render(inWindow('settings', <ControlButtons />));
        fireEvent.doubleClick(dialog(), { clientY: 10 });

        expect(dialog()).not.toHaveAttribute('data-zoomed');
        expect(screen.getByRole('button', { name: 'controls.maximise' })).toBeDisabled();
    });
});

describe('moving a window', () => {
    const placeOf = (node: HTMLElement) => [node.style.getPropertyValue('--dx'), node.style.getPropertyValue('--dy')];
    // jsdom has no PointerEvent.
    const pointer = (
        node: Element,
        type: string,
        { pointerType = 'mouse', ...at }: MouseEventInit & { pointerType?: string },
    ) => fireEvent(node, Object.assign(new MouseEvent(type, { bubbles: true, ...at }), { pointerType, pointerId: 1 }));
    const press = (node: Element, at = {}) => pointer(node, 'pointerdown', { clientX: 100, clientY: 10, ...at });
    const moveTo = (clientX: number, clientY: number) => pointer(dialog(), 'pointermove', { clientX, clientY });

    beforeEach(() => {
        HTMLElement.prototype.setPointerCapture = jest.fn();
    });

    afterEach(() => {
        delete (window as Partial<Window & typeof globalThis>).matchMedia;
    });

    it('follows the pointer from the title bar until it is let go', () => {
        render(inWindow('settings', <p>Panel</p>));
        press(screen.getByText('Panel'));
        moveTo(130, 50);
        expect(placeOf(dialog())).toEqual(['30px', '40px']);

        fireEvent.lostPointerCapture(dialog());
        moveTo(400, 400);
        expect(placeOf(dialog())).toEqual(['30px', '40px']);
    });

    it.each([
        ['under the title bar', { clientY: 200 }],
        ['with a finger, which scrolls', { pointerType: 'touch' }],
        ['with another button', { button: 2 }],
    ])('stays %s', (_, at) => {
        render(inWindow('settings', <p>Panel</p>));
        press(screen.getByText('Panel'), at);
        moveTo(300, 300);

        expect(placeOf(dialog())).toEqual(['', '']);
    });

    it('stays when what is pressed does something else', () => {
        render(
            inWindow(
                'home',
                <>
                    <ControlButtons />
                    <div className="ch-editor-tab">index.tsx</div>
                </>,
            ),
        );
        press(screen.getByRole('button', { name: 'controls.close' }));
        moveTo(300, 300);
        press(screen.getByText('index.tsx'));
        moveTo(300, 300);

        expect(placeOf(dialog())).toEqual(['', '']);
    });

    it('neither selects text nor loses the focus from the title bar', () => {
        render(inWindow('settings', <p>Panel</p>));

        expect(fireEvent.mouseDown(screen.getByText('Panel'), { clientY: 10 })).toBe(false);
        expect(fireEvent.mouseDown(screen.getByText('Panel'), { clientY: 200 })).toBe(true);
    });

    it('goes with the arrow keys, when it is the window that has the focus', () => {
        render(inWindow('settings', <ControlButtons />));
        fireEvent.keyDown(dialog(), { key: 'ArrowRight' });
        fireEvent.keyDown(dialog(), { key: 'ArrowUp' });
        expect(placeOf(dialog())).toEqual(['0px', '-24px']);

        fireEvent.keyDown(dialog(), { key: 'ArrowLeft', altKey: true });
        fireEvent.keyDown(screen.getByRole('button', { name: 'controls.close' }), { key: 'ArrowLeft' });
        expect(placeOf(dialog())).toEqual(['0px', '-24px']);
    });

    it('does not move while it fills the desktop', () => {
        render(inWindow('legal', <ControlButtons />));
        fireEvent.click(screen.getByRole('button', { name: 'controls.maximise' }));
        fireEvent.keyDown(dialog(), { key: 'ArrowRight' });

        expect(placeOf(dialog())).toEqual(['', '']);
    });

    it('neither moves nor zooms on a phone', () => {
        window.matchMedia = jest.fn().mockReturnValue({
            matches: true,
            addEventListener: jest.fn(),
            removeEventListener: jest.fn(),
        });
        render(inWindow('legal', <ControlButtons />));
        expect(screen.getByRole('button', { name: 'controls.maximise' })).toBeDisabled();

        fireEvent.doubleClick(dialog(), { clientY: 10 });
        press(dialog());
        moveTo(300, 300);
        expect(dialog()).not.toHaveAttribute('data-zoomed');
        expect(placeOf(dialog())).toEqual(['', '']);
    });
});

describe('several windows', () => {
    const windowOf = (app: string) => document.querySelector<HTMLElement>(`[role=dialog][data-app=${app}]`)!;
    // The one that is not of the page goes to the back.
    const open = () =>
        render(
            <>
                <button type="button" data-dock-app="home" />
                <button type="button" data-dock-app="nextLeak settings" />
                <RouteProvider>
                    <WindowsProvider>
                        <Window app="home">
                            <ControlButtons />
                        </Window>
                        <Window app="settings">
                            <input aria-label="Search" />
                            <ControlButtons />
                        </Window>
                    </WindowsProvider>
                </RouteProvider>
            </>,
        );
    const click = (app: string, id: string) => fireEvent.click(windowOf(app).querySelector(`[data-testid=${id}]`)!);

    it('raises the one that is pressed, which takes the focus', () => {
        open();
        expect(windowOf('settings')).toHaveAttribute('data-front', 'false');
        expect(windowOf('settings').firstElementChild).toHaveAttribute('inert');

        fireEvent.pointerDown(windowOf('settings'), { clientY: 200 });
        expect(windowOf('settings')).toHaveAttribute('data-front', 'true');
        expect(windowOf('home')).toHaveAttribute('data-front', 'false');
        expect(windowOf('settings')).toHaveFocus();
    });

    it('gives the focus back to what had it in the window', () => {
        open();
        fireEvent.pointerDown(windowOf('settings'), { clientY: 200 });
        const input = screen.getByLabelText('Search');
        act(() => input.focus());
        fireEvent.pointerDown(windowOf('home'), { clientY: 200 });
        act(() => input.blur());
        fireEvent.pointerDown(windowOf('settings'), { clientY: 200 });

        expect(input).toHaveFocus();
    });

    it('keeps on top the one that is leaving', () => {
        open();
        click('home', 'minimise');

        expect(windowOf('home')).toHaveAttribute('data-state', 'minimised');
        expect(windowOf('settings')).toHaveAttribute('data-front', 'true');
        expect(Number(windowOf('home').style.zIndex)).toBeGreaterThan(Number(windowOf('settings').style.zIndex));
    });

    it('gives the focus to the icon of the last one that goes', () => {
        open();
        click('home', 'minimise');
        click('settings', 'minimise');

        expect(document.querySelector('[data-dock-app~=settings]')).toHaveFocus();
    });
});

describe('the content', () => {
    it('has a title bar, a body and a foot', () => {
        render(<WindowContent header="Title" body="Text" footer="Foot" withPadding className="own" />);

        expect(screen.getByTestId('dialog-header')).toHaveTextContent('Title');
        expect(screen.getByTestId('dialog-body')).toHaveTextContent('Text');
        expect(screen.getByTestId('dialog-footer')).toHaveTextContent('Foot');
        expect(screen.getByTestId('dialog-body').parentElement).toHaveClass('content', 'padding', 'own');
    });
});

describe('an error', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    afterAll(() => consoleError.mockRestore());

    let error: Error | null;
    const Page = () => {
        if (error) throw error;
        return <p>Working</p>;
    };

    beforeEach(() => {
        error = new Error('boom');
    });

    it('stays in its window, and can be tried again', () => {
        render(inWindow('settings', <Page />));
        expect(screen.getByRole('alert')).toHaveTextContent('window.error.message');
        expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'controls.close' })).toBeEnabled();
        expect(document.title).toBe('settings.breadcrumb');
        expect(metaRobots()).toBe('noindex');

        error = null;
        act(() => screen.getByRole('button', { name: 'window.error.retry' }).click());
        expect(screen.getByText('Working')).toBeInTheDocument();
    });

    it('asks for a reload when it is the code that did not arrive', () => {
        error = Object.assign(new Error('Loading chunk 1 failed.'), { name: 'ChunkLoadError' });
        render(inWindow('settings', <Page />));

        expect(screen.getByRole('button', { name: 'window.error.reload' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'window.error.retry' })).not.toBeInTheDocument();
    });

    it('has a window also when the layout of the app is what fails', () => {
        const Layout = () => {
            if (error) throw error;
            return (
                <Window app="settings">
                    <p>Working</p>
                </Window>
            );
        };
        render(
            inWindow(
                'home',
                <SlotBoundary app="settings">
                    <Layout />
                </SlotBoundary>,
            ),
        );
        const settings = document.querySelector('[data-app="settings"]');

        expect(settings).toHaveTextContent('window.error.message');
    });
});

describe('a notice', () => {
    it('can go in a window that already has its title bar', () => {
        render(inWindow('legal', <WindowNotice inset messageId="window.notFound.message" />));

        expect(screen.getByRole('alert')).toHaveTextContent('window.notFound.message');
        expect(screen.queryByTestId('controls')).not.toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
});

describe('the head of the page', () => {
    it('belongs to the window in front, with its own route', () => {
        render(inWindow('settings', <SEO meta={{ title: 'Preferences' }} />));

        expect(document.title).toBe('Preferences');
        expect(document.head.querySelector('link[rel=canonical]')?.getAttribute('href')).toMatch(/\/settings$/);
    });

    it('is not written by a window that is hidden', () => {
        render(
            inWindow(
                'settings',
                <>
                    <SEO meta={{ title: 'Preferences' }} />
                    <ControlButtons />
                </>,
            ),
        );
        fireEvent.click(screen.getByRole('button', { name: 'controls.minimise' }));

        expect(document.title).toBe('Xabier Lameiro');
        expect(document.head.querySelector('link[rel=canonical]')).toBeNull();
    });
});
