/** @jest-environment node */
import fetchMock from 'jest-fetch-mock';
import { readLatestDeployment } from '@/services/github';

const DEPLOYMENT = {
    id: 42,
    created_at: '2026-12-22T13:39:21Z',
    creator: { login: 'github-actions[bot]', type: 'Bot' },
};
// GitHub answers newest first.
const STATUSES = [
    { state: 'success', created_at: '2026-12-22T13:42:31Z' },
    { state: 'in_progress', created_at: '2026-12-22T13:39:23Z' },
];

const respond = (deployments: unknown, statuses: unknown = STATUSES) =>
    fetchMock.mockResponses(JSON.stringify(deployments), JSON.stringify(statuses));

const read = () => readLatestDeployment('production');

describe('readLatestDeployment', () => {
    const originalEnv = { ...process.env };

    beforeEach(() => {
        fetchMock.resetMocks();
        process.env.GITHUB_TOKEN = 'token';
    });

    afterEach(() => {
        process.env = { ...originalEnv };
    });

    it('returns the last production deployment that GitHub recorded', async () => {
        respond([DEPLOYMENT]);

        const deployment = await read();

        const [[deploymentsUrl, options], [statusesUrl]] = fetchMock.mock.calls;
        expect(deploymentsUrl).toBe(
            'https://api.github.com/repos/xabierlameiro/the-last-dance/deployments?environment=Production&per_page=1'
        );
        expect(statusesUrl).toContain('/deployments/42/statuses');
        expect(options?.headers).toMatchObject({ Authorization: 'Bearer token' });
        expect(deployment).toEqual({
            status: 'READY',
            environment: 'production',
            createdAt: '2026-12-22T13:39:21Z',
            buildingAt: '2026-12-22T13:39:23Z',
            ready: '2026-12-22T13:42:31Z',
            username: 'xabierlameiro',
        });
    });

    it('asks without a token when there is none, since the repository is public', async () => {
        delete process.env.GITHUB_TOKEN;
        respond([DEPLOYMENT]);

        await read();

        expect(fetchMock.mock.calls[0][1]?.headers).not.toHaveProperty('Authorization');
    });

    it('names the person when a person deployed', async () => {
        respond([{ ...DEPLOYMENT, creator: { login: 'someone', type: 'User' } }]);

        const deployment = await read();

        expect(deployment).toEqual(expect.objectContaining({ username: 'someone' }));
    });

    it.each([
        ['in_progress', 'BUILDING'],
        ['queued', 'QUEUED'],
        ['pending', 'QUEUED'],
        ['failure', 'ERROR'],
        ['error', 'ERROR'],
        ['inactive', 'DELETED'],
    ])('shows %s as %s', async (state, status) => {
        respond([DEPLOYMENT], [{ state, created_at: '2026-12-22T13:39:23Z' }]);

        const deployment = await read();

        expect(deployment).toEqual(expect.objectContaining({ status, ready: '' }));
    });

    it('shows a deployment without any status as queued', async () => {
        respond([DEPLOYMENT], []);

        const deployment = await read();

        expect(deployment).toEqual(expect.objectContaining({ status: 'QUEUED', buildingAt: '', ready: '' }));
    });

    it.each([
        ['there are no deployments', () => respond([])],
        ['the state is not a known one', () => respond([DEPLOYMENT], [{ state: 'asleep', created_at: '' }])],
        ['the response has another shape', () => respond({ message: 'Not Found' })],
        [
            'GitHub refuses',
            () => fetchMock.mockResponseOnce(JSON.stringify({ message: 'secret detail' }), { status: 403 }),
        ],
        ['GitHub does not answer', () => fetchMock.mockRejectOnce(new Error('secret detail'))],
    ])('fails when %s', async (_case, arrange) => {
        arrange();

        await expect(read()).rejects.toThrow();
    });
});
