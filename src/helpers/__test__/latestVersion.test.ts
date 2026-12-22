import type { GetStaticPropsContext } from 'next';
import fetchMock from 'jest-fetch-mock';
import { latestVersionProps } from '../latestVersion';

const getStaticProps = latestVersionProps('next-leak', '0.1.0');
const context = (revalidateReason: GetStaticPropsContext['revalidateReason']) => ({ revalidateReason });

describe('latestVersionProps', () => {
    beforeEach(() => {
        fetchMock.resetMocks();
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    afterEach(() => {
        jest.restoreAllMocks();
        delete process.env.PIN_TOOL_VERSIONS;
    });

    it('returns the version npm serves and asks again in an hour', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({ version: '0.2.0', name: 'next-leak' }));

        await expect(getStaticProps(context('stale'))).resolves.toEqual({
            props: { latestVersion: '0.2.0' },
            revalidate: 3600,
        });
        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://registry.npmjs.org/next-leak/latest');
    });

    it('falls back to the checked version when npm fails during a build', async () => {
        fetchMock.mockResponseOnce('', { status: 503 });

        await expect(getStaticProps(context('build'))).resolves.toEqual({
            props: { latestVersion: '0.1.0' },
            revalidate: 60,
        });
    });

    // Next keeps the page it already served when a regeneration throws.
    it.each([
        ['npm fails', '', 503],
        ['the answer has no version', '{}', 200],
    ])('throws in a regeneration when %s', async (_, body, status) => {
        fetchMock.mockResponseOnce(body, { status });
        await expect(getStaticProps(context('stale'))).rejects.toThrow();
    });

    it('does not ask npm when the versions are pinned', async () => {
        process.env.PIN_TOOL_VERSIONS = '1';

        await expect(getStaticProps(context('build'))).resolves.toEqual({ props: { latestVersion: '0.1.0' } });
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
