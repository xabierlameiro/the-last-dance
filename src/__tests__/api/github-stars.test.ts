/** @jest-environment node */
import fetchMock from 'jest-fetch-mock';
import { GET } from '../../app/api/github-stars/route';
import { ask, cacheOf } from '../../__test__/apiRequest';

const repo = {
    stargazers_count: 42,
    forks_count: 7,
    subscribers_count: 3,
    open_issues_count: 5,
    pushed_at: '2026-09-19T08:00:00Z',
};

describe('/api/github-stars', () => {
    beforeEach(() => {
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        fetchMock.resetMocks();
    });

    it('returns the five repository counters the menu bar reads', async () => {
        fetchMock.mockResponseOnce(JSON.stringify(repo));

        const res = await ask(GET);

        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.github.com/repos/xabierlameiro/the-last-dance');
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({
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

        const res = await ask(GET);

        const body = await res.text();
        expect(body).not.toContain('owner');
        expect(body).not.toContain('12345');
    });

    it('sets a long cache header, so a visitor does not spend a token-quota request', async () => {
        fetchMock.mockResponseOnce(JSON.stringify(repo));

        const res = await ask(GET);

        expect(cacheOf(res)).toContain('s-maxage=');
    });

    // SDD-L02 regression test. This route used to forward GitHub's raw message, which under rate
    // limiting reads "API rate limit exceeded for user ID 12345" — the owner's numeric account id —
    // and on a revoked token reads "Bad credentials", a live oracle for when the PAT broke. The
    // upstream detail must never reach the client.
    it('does not leak the upstream GitHub error message', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({ message: 'API rate limit exceeded for user ID 12345.' }), {
            status: 403,
        });

        const res = await ask(GET);

        expect(res.status).toBe(500);
        const body = await res.text();
        expect(JSON.parse(body)).toEqual({ error: 'Internal server error' });
        expect(body).not.toContain('12345');
        expect(body).not.toContain('rate limit');
    });

    it('returns the same generic payload when GitHub does not answer', async () => {
        fetchMock.mockRejectOnce(new Error('network down'));

        const res = await ask(GET);

        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: 'Internal server error' });
    });
});
