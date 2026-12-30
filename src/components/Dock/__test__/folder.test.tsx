import { act, render, screen } from '@/test';
import userEvent from '@testing-library/user-event';
import Dock from '../';
import { useWindows, WindowsProvider, type WindowsAction } from '@/context/windows';

/** Lets a test move the windows of the desktop. */
const dispatch = jest.fn<void, [WindowsAction]>();
const Windows = () => {
    dispatch.mockImplementation(useWindows().dispatch);
    return null;
};

const dock = () => (
    <WindowsProvider>
        <Windows />
        <Dock />
    </WindowsProvider>
);

/*
 * SDD-015. The folder is the only Dock item that is not a link, so it is the only one that has to
 * answer for its own keyboard and focus behaviour.
 */
describe('Dock folder', () => {
    it('starts closed, with the panel hidden but present', () => {
        render(dock());
        const trigger = screen.getByRole('button', { name: 'dock.tools' });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        const panel = document.getElementById('dock-tools-panel');
        expect(panel).toBeInTheDocument();
        expect(panel).toHaveAttribute('hidden');
    });

    it('opens on click and closes again on a second click', async () => {
        const user = userEvent.setup();
        render(dock());
        const trigger = screen.getByRole('button', { name: 'dock.tools' });

        await user.click(trigger);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(document.getElementById('dock-tools-panel')).not.toHaveAttribute('hidden');
        expect(screen.getByRole('link', { name: 'dock.nextCoverage' })).toHaveAttribute('href', '/next-coverage');
        expect(screen.getByRole('link', { name: 'dock.dotenvCodegen' })).toHaveAttribute('href', '/dotenv-codegen');

        await user.click(trigger);
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    // Escape has to give the focus back, or it lands on <body> and the Dock is lost.
    it('closes on Escape and returns focus to the trigger', async () => {
        const user = userEvent.setup();
        render(dock());
        const trigger = screen.getByRole('button', { name: 'dock.tools' });

        await user.click(trigger);
        await user.keyboard('{Escape}');

        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).toHaveFocus();
    });

    it('closes when a click lands outside it', async () => {
        const user = userEvent.setup();
        render(dock());
        const trigger = screen.getByRole('button', { name: 'dock.tools' });

        await user.click(trigger);
        await user.click(document.body);

        expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    it('opens from the keyboard', async () => {
        const user = userEvent.setup();
        render(dock());
        const trigger = screen.getByRole('button', { name: 'dock.tools' });

        trigger.focus();
        await user.keyboard('{Enter}');

        expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it('marks the tools that are running, inside and in the Dock', () => {
        render(dock());
        act(() => {
            dispatch({ type: 'mount', app: 'nextCoverage' });
            dispatch({ type: 'mount', app: 'nextLeak' });
            dispatch({ type: 'hide', app: 'nextLeak', how: 'minimised', toDesktop: false });
        });

        const entry = (id: string) => screen.getByTestId(`tools-${id}`).querySelector('a');
        expect(entry('next-coverage')).toHaveClass('running');
        expect(entry('next-coverage')).toHaveAttribute('aria-label', 'dock.state.open');
        expect(entry('next-leak')).toHaveClass('running');
        expect(entry('next-leak')).toHaveAttribute('aria-label', 'dock.state.minimised');
        expect(entry('dotenv-codegen')).not.toHaveClass('running');
        expect(entry('dotenv-codegen')).not.toHaveAttribute('aria-label');

        expect(screen.getByTestId('tools')).toHaveClass('running');
        expect(screen.getByRole('button', { name: 'dock.state.open' })).toHaveAttribute('aria-expanded', 'false');
    });

    it('closes when Tab leaves it, and not between its links', async () => {
        const user = userEvent.setup();
        render(dock());
        const trigger = screen.getByRole('button', { name: 'dock.tools' });

        await user.click(trigger);
        await user.tab();
        expect(screen.getByRole('link', { name: 'dock.nextLeak' })).toHaveFocus();
        expect(trigger).toHaveAttribute('aria-expanded', 'true');

        await user.tab({ shift: true });
        await user.tab({ shift: true });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
});
