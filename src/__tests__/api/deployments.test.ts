import fetchMock from 'jest-fetch-mock';
import handler from '../../pages/api/deployments';
import { createMockResponse, createRequest } from '../../__test__/apiMocks';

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

const callHandler = async () => {
    const res = createMockResponse();
    await handler(createRequest(), res);
    return res;
};

describe('/api/deployments', () => {
    const originalEnv = { ...process.env };

    beforeEach(() => {
        fetchMock.resetMocks();
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        process.env.NEXT_PUBLIC_ENV = 'production';
        process.env.GITHUB_TOKEN = 'token';
    });

    afterEach(() => {
        jest.restoreAllMocks();
        process.env = { ...originalEnv };
    });

    it('returns the last production deployment that GitHub recorded', async () => {
        respond([DEPLOYMENT]);

        const res = await callHandler();

        const [[deploymentsUrl, options], [statusesUrl]] = fetchMock.mock.calls;
        expect(deploymentsUrl).toBe(
            'https://api.github.com/repos/xabierlameiro/the-last-dance/deployments?environment=Production&per_page=1'
        );
        expect(statusesUrl).toContain('/deployments/42/statuses');
        expect(options?.headers).toMatchObject({ Authorization: 'Bearer token' });
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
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

        const res = await callHandler();

        expect(fetchMock.mock.calls[0][1]?.headers).not.toHaveProperty('Authorization');
        expect(res.status).toHaveBeenCalledWith(200);
    });

    it('names the person when a person deployed', async () => {
        respond([{ ...DEPLOYMENT, creator: { login: 'someone', type: 'User' } }]);

        const res = await callHandler();

        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ username: 'someone' }));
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

        const res = await callHandler();

        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ status, ready: '' }));
    });

    it('shows a deployment without any status as queued', async () => {
        respond([DEPLOYMENT], []);

        const res = await callHandler();

        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'QUEUED', buildingAt: '', ready: '' }));
    });

    it.each([
        ['there are no deployments', () => respond([])],
        ['the state is not a known one', () => respond([DEPLOYMENT], [{ state: 'asleep', created_at: '' }])],
        ['the response has another shape', () => respond({ message: 'Not Found' })],
        ['GitHub refuses', () => fetchMock.mockResponseOnce(JSON.stringify({ message: 'secret detail' }), { status: 403 })],
        ['GitHub does not answer', () => fetchMock.mockRejectOnce(new Error('secret detail'))],
    ])('answers a flat error when %s', async (_case, arrange) => {
        arrange();

        const res = await callHandler();

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
        expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    });

    it('reports a configuration error when the environment is not a known one', async () => {
        delete process.env.NEXT_PUBLIC_ENV;

        const res = await callHandler();

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Configuration error' });
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
