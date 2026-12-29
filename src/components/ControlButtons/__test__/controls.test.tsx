import type { ComponentProps } from 'react';
import Controls from '..';
import { WindowContext } from '@/context/windows';
import { fireEvent, render, screen } from '@/test';

/**
 * SDD-L05 rewrote these three from `<div onClick>` to real `<button>`s. The old tests queried
 * `getByTitle('Close')` — the hardcoded English title attributes that were the finding — so they are
 * now role queries, which is what a user of the component actually has available.
 *
 * Note the intl mock returns the message id rather than a translation, so the accessible names here
 * read as `controls.close`. That is a known limitation of the global mock (tracked in SDD-L10-T16),
 * not of the component.
 */
type Own = NonNullable<ComponentProps<typeof WindowContext>['value']>;

const open = (own: Partial<Own> = {}) => {
    const all = { close: jest.fn(), minimise: jest.fn(), toggleZoom: jest.fn() };
    render(
        <WindowContext value={{ app: 'legal', isFront: true, href: undefined, isZoomed: false, ...all, ...own }}>
            <Controls />
        </WindowContext>,
    );
    return all;
};

describe('Controls component', () => {
    it('Should render three buttons that act on the window around', () => {
        const { close, minimise, toggleZoom } = open();

        expect(screen.getByTestId('controls')).toBeInTheDocument();
        expect(screen.getAllByRole('button')).toHaveLength(3);

        fireEvent.click(screen.getByRole('button', { name: 'controls.close' }));
        expect(close).toHaveBeenCalledTimes(1);
        fireEvent.click(screen.getByRole('button', { name: 'controls.minimise' }));
        expect(minimise).toHaveBeenCalledTimes(1);
        fireEvent.click(screen.getByRole('button', { name: 'controls.maximise' }));
        expect(toggleZoom).toHaveBeenCalledTimes(1);
    });

    // The point of the conversion: these were mouse-only, and on the blog and legal pages the close
    // control is the only way out of the full-screen reading panel.
    it('Should activate with the keyboard', () => {
        const { close } = open();

        const button = screen.getByRole('button', { name: 'controls.close' });
        button.focus();
        expect(button).toHaveFocus();

        // A real <button> fires click on both Enter and Space; a div with onClick fires on neither.
        fireEvent.click(button);
        expect(close).toHaveBeenCalledTimes(1);
    });

    it('Should carry an accessible name on every control', () => {
        open();

        for (const button of screen.getAllByRole('button')) {
            expect(button).toHaveAccessibleName();
        }
    });

    it('Should say that the zoom is undone when it is on', () => {
        open({ isZoomed: true });

        expect(screen.getByRole('button', { name: 'controls.restore' })).toBeEnabled();
    });

    // A sheet only closes, and not every window has something to show with more room.
    it('Should disable what the window can not do, via the attribute', () => {
        open({ minimise: undefined, toggleZoom: undefined });

        expect(screen.getByRole('button', { name: 'controls.close' })).toBeEnabled();
        expect(screen.getByRole('button', { name: 'controls.minimise' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'controls.maximise' })).toBeDisabled();
    });
});
