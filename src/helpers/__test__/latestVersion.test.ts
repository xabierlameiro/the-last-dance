import fetchMock from 'jest-fetch-mock';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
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
        delete process.env.NEXT_PHASE;
    });

    it('returns the version npm serves', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({ version: '0.2.0', name: 'next-leak' }));

        await expect(read()).resolves.toBe('0.2.0');
        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://registry.npmjs.org/next-leak/latest');
    });

    it('falls back to the checked version when npm fails during a build', async () => {
        process.env.NEXT_PHASE = PHASE_PRODUCTION_BUILD;
        fetchMock.mockResponseOnce('', { status: 503 });

        await expect(read()).resolves.toBe('0.1.0');
    });

    // Next keeps the page it already served when a regeneration throws.
    it.each([
        ['npm fails', '', 503],
        ['the answer has no version', '{}', 200],
    ])('throws in a regeneration when %s', async (_, body, status) => {
        fetchMock.mockResponseOnce(body, { status });
        await expect(read()).rejects.toThrow();
    });

    it('does not ask npm when the versions are pinned', async () => {
        process.env.PIN_TOOL_VERSIONS = '1';

        await expect(read()).resolves.toBe('0.1.0');
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
