/** @jest-environment node */
import fetchMock from 'jest-fetch-mock';
import { readRepositoryStats } from '@/services/github';

const repo = {
    stargazers_count: 42,
    forks_count: 7,
    subscribers_count: 3,
    open_issues_count: 5,
    pushed_at: '2026-09-19T08:00:00Z',
};

describe('readRepositoryStats', () => {
    beforeEach(() => {
        fetchMock.resetMocks();
    });

    it('returns the five repository counters the menu bar reads', async () => {
        fetchMock.mockResponseOnce(JSON.stringify(repo));

        const stats = await readRepositoryStats();

        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.github.com/repos/xabierlameiro/the-last-dance');
        expect(stats).toEqual({
            stars: 42,
            forks: 7,
            watchers: 3,
            issues: 5,
            pushedAt: '2026-09-19T08:00:00Z',
        });
    });

    /**
     * GitHub answers with the owner's account object, dozens of URL templates and the repo's
     * visibility settings. Forwarding the payload wholesale would put all of it on every page.
     */
    it('forwards nothing else from the upstream payload', async () => {
        fetchMock.mockResponseOnce(
            JSON.stringify({ ...repo, owner: { id: 12345, login: 'xabierlameiro' }, private: false })
        );

        const stats = await readRepositoryStats();

        expect(Object.keys(stats).sort()).toEqual(['forks', 'issues', 'pushedAt', 'stars', 'watchers']);
    });

    it.each([
        ['refuses', () => fetchMock.mockResponseOnce(JSON.stringify({ message: 'Bad credentials' }), { status: 403 })],
        ['does not answer', () => fetchMock.mockRejectOnce(new Error('network down'))],
    ])('fails when GitHub %s', async (_case, arrange) => {
        arrange();

        await expect(readRepositoryStats()).rejects.toThrow();
    });
});
