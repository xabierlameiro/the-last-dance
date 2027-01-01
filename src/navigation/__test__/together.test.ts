type Listener = (list: { getEntries: () => object[] }) => void;
let listener: Listener;
let together: typeof import('../together');

/** As the browser tells it: `ago` is how long before now it was asked for. */
const answer = (path: string, ago = 0) =>
    listener({
        getEntries: () => [
            {
                name: `http://localhost${path}`,
                startTime: performance.now() - ago,
                responseEnd: performance.now(),
            },
        ],
    });

const router = { push: jest.fn(), prefetch: jest.fn() };
const onLeave = jest.fn();
const go = (hrefs: string[], isWanted = () => true) => together.pushTogether(router, hrefs, { isWanted, onLeave });
const pushed = () => router.push.mock.calls.map(([href]) => href);
const wait = (ms: number) => jest.advanceTimersByTimeAsync(ms);

beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    jest.resetModules();
    window.PerformanceObserver = class {
        constructor(given: Listener) {
            listener = given;
        }
        observe = jest.fn();
    } as unknown as typeof PerformanceObserver;
    together = await import('../together');
    await wait(10_000);
});
afterEach(() => {
    jest.useRealTimers();
    window.history.replaceState(null, '', '/');
    Reflect.deleteProperty(window, 'PerformanceObserver');
});

it('goes at once when there is one page', async () => {
    await expect(go(['/es'])).resolves.toBe(true);

    expect(router.prefetch).not.toHaveBeenCalled();
    expect(pushed()).toEqual(['/es']);
});

it('waits for every page, and the last one is the one in front', async () => {
    const going = go(['/gl/blog/react/compoñentes', '/gl/settings']);
    answer('/gl/settings?_rsc=1');
    await wait(100);
    expect(router.push).not.toHaveBeenCalled();

    answer('/gl/blog/react/compo%C3%B1entes?_rsc=1');
    await wait(100);

    await expect(going).resolves.toBe(true);
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(pushed()).toEqual(['/gl/blog/react/compoñentes', '/gl/settings']);
});

it('does not take the document, or a visit from before, for the page', async () => {
    void go(['/es/bitcoin', '/es/settings']);
    answer('/es/settings?_rsc=1');
    answer('/es/bitcoin');
    answer('/es/bitcoin?_rsc=1', 1000);
    await wait(100);

    expect(router.push).not.toHaveBeenCalled();
});

it('does not wait for what a link already prefetched, while it is fresh', async () => {
    together.notePrefetch('/es/bitcoin');
    together.notePrefetch('/es/settings');
    answer('/es/bitcoin?_rsc=1');
    answer('/es/settings?_rsc=1');

    void go(['/es/bitcoin', '/es/settings']);
    await wait(100);
    expect(pushed()).toHaveLength(2);

    await wait(5 * 60 * 1000);
    void go(['/es/bitcoin', '/es/settings']);
    await wait(100);
    expect(pushed()).toHaveLength(2);
});

it('asks again for the post of next-leak from another page', async () => {
    const post = '/blog/nextjs/nextjs-memory-leak-in-production';
    window.history.replaceState(null, '', '/es/settings');
    together.notePrefetch(post);
    together.notePrefetch('/settings');
    answer(`${post}?_rsc=1`);
    answer('/settings?_rsc=1');
    window.history.replaceState(null, '', '/gl/settings');

    void go([post, '/settings']);
    await wait(100);
    expect(router.push).not.toHaveBeenCalled();

    answer(`${post}?_rsc=2`);
    await wait(100);
    expect(pushed()).toEqual([post, '/settings']);
});

it.each([
    ['leaves out the page that takes more than three seconds', '/es/comments', ['/es/comments', '/es/settings']],
    ['goes alone to the last page when it is the slow one', '/es/bitcoin', ['/es/settings']],
])('%s', async (_, fast, expected) => {
    const going = go(['/es/bitcoin', '/es/comments', '/es/settings']);
    answer(`${fast}?_rsc=1`);
    if (fast === '/es/comments') answer('/es/settings?_rsc=1');
    await wait(3100);

    await expect(going).resolves.toBe(true);
    expect(pushed()).toEqual(expected);
});

it('stays when the visitor went somewhere else', async () => {
    const going = go(['/es/bitcoin', '/es/settings'], () => false);
    await wait(3100);

    await expect(going).resolves.toBe(false);
    expect(onLeave).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
});
