import { render } from '@/test';
import { useLinkStatus } from 'next/link';
import Bounce from '..';

jest.mock('next/link', () => ({ ...jest.requireActual('next/link'), useLinkStatus: jest.fn() }));

const setPending = (pending: boolean) => (useLinkStatus as jest.Mock).mockReturnValue({ pending });
const setReducedMotion = (matches: boolean) => {
    window.matchMedia = jest.fn().mockReturnValue({ matches });
};

const animation = {
    cancel: jest.fn(),
    effect: { getComputedTiming: jest.fn(), updateTiming: jest.fn() },
};
const animate = jest.fn<typeof animation, [Keyframe[], KeyframeAnimationOptions]>(() => animation);

const dock = () => (
    <nav>
        <ul>
            <li>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="" />
                <Bounce />
            </li>
        </ul>
    </nav>
);

describe('Bounce', () => {
    const { matchMedia } = window;

    beforeEach(() => {
        jest.clearAllMocks();
        HTMLElement.prototype.animate = animate as unknown as HTMLElement['animate'];
        setReducedMotion(false);
    });

    afterAll(() => {
        window.matchMedia = matchMedia;
        delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
    });

    it('does nothing while nothing loads', () => {
        setPending(false);
        render(dock());
        expect(animate).not.toHaveBeenCalled();
    });

    it('bounces after 150ms, and lands when the page arrives', () => {
        setPending(true);
        const { rerender } = render(dock());
        expect(animate).toHaveBeenCalledWith(
            expect.arrayContaining([expect.objectContaining({ translate: '0 -16px' })]),
            expect.objectContaining({ delay: 150, iterations: Infinity }),
        );

        animation.effect.getComputedTiming.mockReturnValue({ currentIteration: 2 });
        setPending(false);
        rerender(dock());
        expect(animation.effect.updateTiming).toHaveBeenCalledWith({ iterations: 3 });
        expect(animation.cancel).not.toHaveBeenCalled();
    });

    it('is not seen when the page arrives before', () => {
        setPending(true);
        const { unmount } = render(dock());
        animation.effect.getComputedTiming.mockReturnValue({ currentIteration: null });
        unmount();
        expect(animation.cancel).toHaveBeenCalled();
    });

    it('only dims with reduced motion', () => {
        setPending(true);
        setReducedMotion(true);
        render(dock());
        const [frames] = animate.mock.calls[0]!;
        frames.forEach((frame) => expect(Object.keys(frame)).toEqual(['opacity']));
    });
});
