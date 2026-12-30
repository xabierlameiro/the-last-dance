import type { ComponentProps } from 'react';
import { fireEvent, render, screen } from '@/test';
import { useRouter } from 'next/navigation';
import { Link, RouteProvider } from '..';

type LinkProps = ComponentProps<'a'> & {
    prefetch?: boolean | null;
    onNavigate?: (event: { preventDefault: () => void }) => void;
};

const mockPrevented = jest.fn();

jest.mock('next/link', () => ({
    __esModule: true,
    default: ({ prefetch, children, href, onNavigate, ...props }: LinkProps) => (
        <a
            href={href}
            data-prefetch={String(prefetch)}
            {...props}
            onClick={(event) => {
                event.preventDefault();
                onNavigate?.({ preventDefault: mockPrevented });
            }}
        >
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

        expect(prefetchOf()).toBe('true');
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

describe('a click on a link', () => {
    const click = (href: string, onNavigate?: () => void) => {
        render(
            <Link href={href} onNavigate={onNavigate}>
                Go
            </Link>,
            { wrapper: RouteProvider },
        );
        fireEvent.click(screen.getByRole('link'));
    };

    beforeEach(() => mockPrevented.mockClear());

    it('does not navigate to the open page', () => {
        click('/');

        expect(mockPrevented).toHaveBeenCalledTimes(1);
    });

    it('navigates to another one, and tells the caller', () => {
        const onNavigate = jest.fn();
        click('/settings', onNavigate);

        expect(onNavigate).toHaveBeenCalledTimes(1);
        expect(mockPrevented).not.toHaveBeenCalled();
    });

    it('adds its query to the address, and does not show it in the link', () => {
        render(
            <Link href="/blog/error/a-post" clickQuery="tag=node">
                Go
            </Link>,
            { wrapper: RouteProvider },
        );
        const router = useRouter();
        const link = screen.getByRole('link');
        expect(link).toHaveAttribute('href', '/blog/error/a-post');

        fireEvent.mouseEnter(link);
        expect(prefetchOf()).toBe('false');
        expect(router.prefetch).toHaveBeenCalledWith('/blog/error/a-post?tag=node', { kind: 'full' });

        fireEvent.click(link);
        expect(mockPrevented).toHaveBeenCalledTimes(1);
        expect(router.push).toHaveBeenCalledWith('/blog/error/a-post?tag=node');
    });
});
