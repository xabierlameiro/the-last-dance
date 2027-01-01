import fetchMock from 'jest-fetch-mock';
import { readLatestVersion } from '../latestVersion';

const read = () => readLatestVersion('next-leak', '0.1.0');

describe('readLatestVersion', () => {
    beforeEach(() => {
        fetchMock.resetMocks();
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    afterEach(() => {
        jest.restoreAllMocks();
        delete process.env.PIN_TOOL_VERSIONS;
    });

    it('returns the version npm serves', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({ version: '0.2.0', name: 'next-leak' }));

        await expect(read()).resolves.toBe('0.2.0');
        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://registry.npmjs.org/next-leak/latest');
    });

    it.each([
        ['npm fails', '', 503],
        ['the answer has no version', '{}', 200],
    ])('falls back to the checked version when %s', async (_, body, status) => {
        fetchMock.mockResponseOnce(body, { status });

        await expect(read()).resolves.toBe('0.1.0');
    });

    it('does not ask npm when the versions are pinned', async () => {
        process.env.PIN_TOOL_VERSIONS = '1';

        await expect(read()).resolves.toBe('0.1.0');
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
