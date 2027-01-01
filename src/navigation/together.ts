import type { useRouter } from 'next/navigation';
import { nextLeakPost } from '@/constants/nextLeakPost';
import { withoutLocale } from '@/helpers/locale';

type Router = Pick<ReturnType<typeof useRouter>, 'push' | 'prefetch'>;

/** After this, better without the other windows than waiting. */
const LONGEST_WAIT_MS = 3000;
/** Under the five minutes that the router keeps what it prefetched. */
const FRESH_MS = 4 * 60 * 1000;

const pathOf = (href: string): string => new URL(href, window.location.href).pathname;

/** Where the router already is while the address bar still shows the page before. */
let heading: string | undefined;
const place = (): string => heading ?? window.location.pathname;

export const noteArrival = () => {
    heading = undefined;
};

/**
 * The pages that open in a sheet from some places. The router keeps an answer for each place they are asked from.
 */
const CAUGHT = new Set<string>(Object.values(nextLeakPost).map(({ href }) => href));
const keyOf = (pathname: string): string => (CAUGHT.has(withoutLocale(pathname)) ? `${place()} ${pathname}` : pathname);

/**
 * Next does not say when a prefetch ends, nor whether it had the page already, so this keeps count: what was
 * asked for, by path, and when the browser got each answer. A visit also asks for the page, and the router does
 * not keep that one.
 */
const asked = new Map<string, { key: string; time: number }>();
const answered = new Map<string, number>();
const listeners = new Set<() => void>();
let observer: PerformanceObserver | undefined;

const isReady = (pathname: string): boolean => {
    const time = answered.get(keyOf(pathname));
    return time !== undefined && performance.now() - time < FRESH_MS;
};

const readAnswers = (list: PerformanceObserverEntryList) => {
    for (const { name, startTime, responseEnd } of list.getEntries() as PerformanceResourceTiming[]) {
        const { pathname, searchParams } = new URL(name);
        const question = asked.get(pathname);
        if (question && searchParams.has('_rsc') && startTime >= question.time) answered.set(question.key, responseEnd);
    }
    listeners.forEach((listen) => listen());
};

/** To be called just before a page is prefetched in full. */
export const notePrefetch = (href: string) => {
    if (typeof PerformanceObserver === 'undefined') return;
    if (!observer) {
        observer = new PerformanceObserver(readAnswers);
        observer.observe({ type: 'resource' });
    }
    const pathname = pathOf(href);
    const key = keyOf(pathname);
    // The first question stands until its answer is old: the router does not ask twice.
    if (isReady(pathname) || (asked.get(pathname)?.key === key && !answered.has(key))) return;
    answered.delete(key);
    asked.set(pathname, { key, time: performance.now() });
};

const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
        window.setTimeout(resolve, ms);
    });

/** Gives the pages that did not come in time. */
const waitForPrefetch = async (hrefs: string[]): Promise<Set<string>> => {
    const missing = () => hrefs.map(pathOf).filter((pathname) => !isReady(pathname));
    if (observer && missing().length) {
        let wake: () => void = () => undefined;
        const listen = () => {
            if (!missing().length) wake();
        };
        listeners.add(listen);
        const everything = new Promise<void>((resolve) => {
            wake = resolve;
        });
        await Promise.race([everything, sleep(LONGEST_WAIT_MS)]);
        listeners.delete(listen);
    }
    const late = new Set(missing());
    // The router reads the answer a moment after the browser has it.
    await sleep(0);
    return late;
};

/**
 * @description Goes to the last page with the others open in their slots, as one step of the history.
 *
 * A navigation only fills the slot of its page. Those that start in the same tick and have everything prefetched
 * are applied one over another before React renders, so only the last one reaches the address bar. One that still
 * has to wait for the server is left out, and when it is the last one it goes alone.
 *
 * @param isWanted - False when the visitor went somewhere else in the meantime.
 * @param onLeave - What to do once the pages are ready.
 * @returns False when it stayed.
 */
export const pushTogether = async (
    router: Router,
    hrefs: string[],
    { isWanted, onLeave }: { isWanted: () => boolean; onLeave: () => void },
): Promise<boolean> => {
    const last = hrefs.at(-1);
    if (last === undefined) return false;
    let ready = [last];
    if (hrefs.length > 1) {
        let from: string;
        let missing: Set<string>;
        do {
            from = place();
            hrefs.forEach((href) => {
                notePrefetch(href);
                router.prefetch(href, { kind: 'full' } as Parameters<Router['prefetch']>[1]);
            });
            missing = await waitForPrefetch(hrefs);
            if (!isWanted()) return false;
            // Another change of language, chosen before this one, has just arrived.
        } while (from !== place());
        if (!missing.has(pathOf(last))) ready = hrefs.filter((href) => !missing.has(pathOf(href)));
    }
    onLeave();
    ready.forEach((href) => router.push(href));
    heading = pathOf(last);
    return true;
};
