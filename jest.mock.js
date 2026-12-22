// Mock environment variables
process.env.NEXT_PUBLIC_DOMAIN = 'https://xabierlameiro.com';

jest.mock('react-intl', () => {
    // The header clock formats a `Date`, and a `Date` cannot be a React child.
    const echoDate = (date) => (date instanceof Date ? date.toISOString() : date);

    return {
        useIntl: () => ({
            formatMessage: (object) => object.id,
            formatDate: echoDate,
            formatTime: echoDate,
            formatRelativeTime: (value, unit) => `${value} ${unit}`,
            formatNumber: (number) => number,
        }),
        // SDD-L08: `ErrorBoundary` is a class component, so it cannot call `useIntl` and reads the
        // same context through `FormattedMessage` instead. Returning the id matches what `formatMessage`
        // does above, so assertions read the same way whichever API a component uses.
        FormattedMessage: ({ id }) => id,
    };
});

const mockRouter = { push: jest.fn(), back: jest.fn(), refresh: jest.fn(), prefetch: jest.fn() };

/**
 * `jest.fn` rather than plain functions, so a test can change the language or the path. jest.setup.js puts
 * these defaults back before each one, so a change can not leak into the next.
 */
const mockNavigation = {
    usePathname: () => '/',
    useParams: () => ({ lang: 'en' }),
    useRouter: () => mockRouter,
    useSelectedLayoutSegments: () => [],
};

jest.mock('next/navigation', () => ({
    ...jest.requireActual('next/navigation'),
    ...Object.fromEntries(Object.entries(mockNavigation).map(([name, value]) => [name, jest.fn(value)])),
    __defaults: mockNavigation,
}));

global.fetch = jest.fn(() =>
    Promise.resolve({
        json: () => Promise.resolve({}),
    })
);

// jsdom does not implement AbortSignal.timeout, which Node 22 has and which src/helpers/http.ts uses
// to bound every outbound API-route fetch. Without this the routes throw under test while working in
// production — a gap in the test environment, not in the code, so it is polyfilled here rather than
// guarded at the call site.
if (typeof AbortSignal.timeout !== 'function') {
    AbortSignal.timeout = (ms) => {
        const controller = new AbortController();
        setTimeout(() => controller.abort(new DOMException('TimeoutError', 'TimeoutError')), ms).unref?.();
        return controller.signal;
    };
}

// A test of a route handler runs in the Node environment, which has no window.
if (typeof window !== 'undefined') {
    window.ResizeObserver =
        window.ResizeObserver ||
        jest.fn().mockImplementation(() => ({
            disconnect: jest.fn(),
            observe: jest.fn(),
            unobserve: jest.fn(),
        }));
}
