import { useRouter, usePathname } from 'next/navigation';
import { act, fireEvent, inWindow, render, screen } from '@/test';
import type { AppId } from '@/constants/apps';
import { useWindow, useWindows } from '@/context/windows';
import Sheet from '..';

const { back } = (useRouter as jest.Mock)() as { back: jest.Mock };

const Front = () => {
    const { state, front } = useWindows();
    return <output>{state.sheet ? `sheet over ${front}` : front}</output>;
};

const Questions = () => {
    const own = useWindow();
    return (
        <p>
            {own?.app} at {own?.href}, {own?.isFront ? 'in front' : 'leaving'}
        </p>
    );
};

const page = (under: AppId = 'nextLeak') =>
    inWindow(
        under,
        <>
            <button type="button">Under</button>
            <Front />
            <Sheet app="survey" path="/survey">
                <Questions />
            </Sheet>
        </>,
    );

const visit = (path: string) => (usePathname as jest.Mock).mockReturnValue(path);
const frame = () => document.querySelector('[data-testid=dialog]')?.firstElementChild;

const openAndLeave = () => {
    visit('/survey');
    const view = render(page());
    visit('/next-leak');
    act(() => view.rerender(page()));
    return view;
};

describe('the sheet', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        back.mockClear();
    });
    afterEach(() => jest.useRealTimers());

    it('goes over the windows, which do not answer behind it', () => {
        visit('/survey');
        render(page());

        const sheet = screen.getByTestId('sheet');
        expect(sheet).toHaveAccessibleName('survey.breadcrumb');
        expect(sheet).toHaveFocus();
        expect(sheet).not.toHaveAttribute('aria-modal');
        expect(sheet).toHaveTextContent('survey at /survey, in front');
        expect(screen.getByRole('status')).toHaveTextContent('sheet over nextLeak');
        expect(frame()).toHaveAttribute('inert');
    });

    it('is there only at its own address, and what is behind has the focus again at once', () => {
        visit('/survey');
        const { rerender } = render(page());
        visit('/next-leak');
        act(() => rerender(page()));

        expect(screen.getByTestId('sheet')).toHaveAttribute('inert');
        expect(screen.getByTestId('sheet')).toHaveTextContent('survey at /survey, leaving');
        expect(screen.getByRole('status')).toHaveTextContent('nextLeak');
        expect(frame()).not.toHaveAttribute('inert');

        act(() => void jest.runAllTimers());
        expect(screen.queryByTestId('sheet')).not.toBeInTheDocument();
    });

    it('comes back when its address does before it has gone', () => {
        const { rerender } = openAndLeave();
        visit('/survey');
        act(() => rerender(page()));
        act(() => void jest.runAllTimers());

        expect(screen.getByTestId('sheet')).not.toHaveAttribute('inert');
        fireEvent.click(screen.getByRole('button', { name: 'controls.close' }));
        act(() => void jest.runAllTimers());
        expect(back).toHaveBeenCalledTimes(1);
    });

    it('leaves and then goes back, once however many times it is asked', () => {
        visit('/survey');
        render(page());
        fireEvent.keyDown(document.body, { key: 'a' });
        expect(screen.getByTestId('sheet')).toHaveAttribute('data-state', 'open');

        fireEvent.click(screen.getByTestId('close'));
        fireEvent.keyDown(document.body, { key: 'Escape' });
        expect(screen.getByTestId('sheet')).toHaveAttribute('data-state', 'closing');
        expect(back).not.toHaveBeenCalled();

        act(() => void jest.runAllTimers());
        expect(back).toHaveBeenCalledTimes(1);
    });

    it('does not go back when another page came first', () => {
        visit('/survey');
        const { rerender } = render(page());
        fireEvent.click(screen.getByTestId('close'));
        visit('/next-leak');
        act(() => rerender(page()));
        act(() => void jest.runAllTimers());

        expect(back).not.toHaveBeenCalled();
        expect(screen.queryByTestId('sheet')).not.toBeInTheDocument();
    });

    it('keeps Escape from the cookie banner, unless the focus is there', () => {
        const banner = jest.fn();
        window.addEventListener('keydown', banner);
        visit('/survey');
        render(
            <>
                {page()}
                <button type="button">Reject</button>
            </>,
        );
        const reject = screen.getByRole('button', { name: 'Reject' });
        act(() => reject.focus());
        fireEvent.keyDown(reject, { key: 'Escape' });
        expect(banner).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('sheet')).toHaveAttribute('data-state', 'open');

        act(() => screen.getByTestId('sheet').focus());
        fireEvent.keyDown(screen.getByTestId('sheet'), { key: 'Escape' });
        window.removeEventListener('keydown', banner);
        expect(banner).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('sheet')).toHaveAttribute('data-state', 'closing');
    });

    it('has a plain link to its own window', () => {
        visit('/survey');
        render(page());

        expect(screen.getByRole('link', { name: 'sheet.open' })).toHaveAttribute('href', '/survey');
    });

    it('is not needed when a window already has the page', () => {
        window.history.replaceState(null, '', '/survey?name=Ana');
        visit('/survey');
        const { rerender } = render(page('survey'));
        // The window tells its address after the first render.
        visit('/next-leak');
        act(() => rerender(page('survey')));
        act(() => void jest.runAllTimers());
        visit('/survey');
        act(() => rerender(page('survey')));

        expect(screen.queryByTestId('sheet')).not.toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('survey');
        window.history.replaceState(null, '', '/');
    });
});
