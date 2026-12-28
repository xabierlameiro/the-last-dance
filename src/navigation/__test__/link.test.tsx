import type { ComponentProps } from 'react';
import { fireEvent, render, screen } from '@/test';
import { Link } from '..';

jest.mock('next/link', () => ({
    __esModule: true,
    default: ({ prefetch, children, ...props }: ComponentProps<'a'> & { prefetch?: boolean | null }) => (
        <a data-prefetch={String(prefetch)} {...props}>
            {children}
        </a>
    ),
}));

const prefetchOf = () => screen.getByRole('link').dataset['prefetch'];

describe('what a link prefetches', () => {
    it('is nothing while the visitor does not point at it', () => {
        render(<Link href="/settings">Settings</Link>);

        expect(prefetchOf()).toBe('false');
    });

    it.each([
        ['points at it', fireEvent.mouseEnter],
        ['touches it', fireEvent.touchStart],
        ['focuses it', fireEvent.focus],
    ])('is its page once the visitor %s', (_, act) => {
        render(<Link href="/settings">Settings</Link>);
        act(screen.getByRole('link'));

        expect(prefetchOf()).toBe('null');
    });

    it('is what the link asks for, when it does', () => {
        render(
            <Link href="/settings" prefetch={false}>
                Settings
            </Link>,
        );
        fireEvent.mouseEnter(screen.getByRole('link'));

        expect(prefetchOf()).toBe('false');
    });

    it('does not take the handlers of the caller away', () => {
        const onMouseEnter = jest.fn();
        render(
            <Link href="/settings" onMouseEnter={onMouseEnter}>
                Settings
            </Link>,
        );
        fireEvent.mouseEnter(screen.getByRole('link'));

        expect(onMouseEnter).toHaveBeenCalledTimes(1);
    });
});
