import { render, screen } from '@/test';
import useGithubStars from '../useGithubStars';
import useSWR from 'swr';

jest.mock('swr');

const TestComponent = () => {
    const { data, loading } = useGithubStars();
    return (
        <span data-testid="stars" data-loading={String(loading)}>
            {data?.stars}
        </span>
    );
};

describe('useGithubStars hook', () => {
    it('returns the repository counters', () => {
        (useSWR as jest.Mock).mockReturnValue({
            data: { stars: 42, forks: 7, watchers: 3, issues: 5, pushedAt: '2026-09-19T08:00:00Z' },
            error: false,
            isLoading: false,
        });
        render(<TestComponent />);
        // SDD-L07: the key is a string now, like every sibling hook. It was a `URL` built at module
        // scope, which threw `Invalid URL` during import whenever NEXT_PUBLIC_DOMAIN was unset —
        // failing the whole build rather than the one widget.
        expect(useSWR).toHaveBeenCalledWith(
            `${process.env.NEXT_PUBLIC_DOMAIN}/api/github-stars`,
            expect.any(Function),
            expect.any(Object)
        );
        expect(screen.getByTestId('stars').textContent).toBe('42');
    });

    it('reports loading while it only has the zeroed fallback, as on the server render', () => {
        (useSWR as jest.Mock).mockReturnValue({
            data: { stars: 0, forks: 0, watchers: 0, issues: 0, pushedAt: '' },
            error: undefined,
            isLoading: false,
        });
        render(<TestComponent />);
        expect(screen.getByTestId('stars').getAttribute('data-loading')).toBe('true');
    });

    it('stops loading when the request failed and only the fallback is left', () => {
        (useSWR as jest.Mock).mockReturnValue({
            data: { stars: 0, forks: 0, watchers: 0, issues: 0, pushedAt: '' },
            error: new Error('down'),
            isLoading: false,
        });
        render(<TestComponent />);
        expect(screen.getByTestId('stars').getAttribute('data-loading')).toBe('false');
    });
});
