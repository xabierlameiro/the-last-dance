import { serialize } from 'next-mdx-remote/serialize';
import { compileMdx } from '../mdxCompile';

// The real pipeline is pure ESM and Jest cannot load it (see mdx.test.ts). The build and the e2e
// captures run it on every CI run; this pins the cache around it.
jest.mock('next-mdx-remote/serialize', () => ({ serialize: jest.fn() }));
jest.mock('@/helpers/mdx', () => ({ mdxOptions: { blockJS: false } }));

const mockedSerialize = jest.mocked(serialize);

const compiled = (marker: string) => ({
    compiledSource: `return { default: () => ${JSON.stringify(marker)} }`,
    frontmatter: {},
    scope: {},
});

describe('compileMdx', () => {
    beforeEach(() => {
        mockedSerialize.mockReset();
        mockedSerialize.mockImplementation((source) => Promise.resolve(compiled(String(source))));
    });

    it('compiles a document once and gives the same component after', async () => {
        const first = await compileMdx('# one');
        const second = await compileMdx('# one');

        expect(second).toBe(first);
        expect(mockedSerialize).toHaveBeenCalledTimes(1);
        expect(mockedSerialize).toHaveBeenCalledWith('# one', { blockJS: false }, true);
        expect(first({})).toBe('# one');
    });

    it('compiles each document apart', async () => {
        await compileMdx('# two');
        await compileMdx('# three');

        expect(mockedSerialize).toHaveBeenCalledTimes(2);
    });

    it('tries again after a failed compile', async () => {
        mockedSerialize.mockRejectedValueOnce(new Error('bad mdx'));

        await expect(compileMdx('# four')).rejects.toThrow('bad mdx');
        await expect(compileMdx('# four')).resolves.toBeInstanceOf(Function);
        expect(mockedSerialize).toHaveBeenCalledTimes(2);
    });
});
