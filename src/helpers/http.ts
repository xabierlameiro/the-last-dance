import type * as z from 'zod/mini';
import { describeIssues } from '../types/schemas';

/**
 * Shared outbound-HTTP and cache policy for the API routes.
 *
 * SDD-L02. Both halves of this file exist because the same thing was missing from seven of the eight
 * routes and present in one, which is how the drift started:
 *
 * - **Cache-Control.** Only /api/analytics set one, so every visitor rendering the header invoked six
 *   serverless functions, each hitting a third-party API. That let an anonymous caller spend the
 *   owner's GitHub, Vercel, Search Console, Open-Meteo, CoinGecko and Ariston quotas at will, with
 *   10:1 amplification on /api/weather (5 cities x 2 fetches). Caching at the edge collapses almost
 *   all of it, because the CDN absorbs the repeats.
 * - **Timeouts.** No outbound fetch had one. A slow upstream held a function open until the platform
 *   killed it, which is the cheapest available path to FUNCTION_INVOCATION_TIMEOUT.
 *
 * Centralised rather than copied per route for the reason recorded in helpers/slug.ts: logic
 * duplicated across routes drifts, and tightening one copy while missing the others is how the gap
 * reopens.
 */

/** Every outbound call gets the same ceiling. Five seconds is well inside the function limit. */
export const FETCH_TIMEOUT_MS = 5_000;

/**
 * Cache windows, chosen per upstream rather than uniformly — the constraint is how stale a reader
 * would notice, not how fast the data can change. The site has little traffic, so most misses also start a
 * server, and that costs far more processor time than the answer.
 *
 * `stale-while-revalidate` is the important half: when an upstream is down or a quota is exhausted,
 * the edge serves the last known value instead of an error, so a widget degrades to slightly-old
 * rather than broken.
 */
export const CACHE = {
    /** Analytics view counts, all-time totals. An hour-old total reads identically to a fresh one. */
    analytics: 'public, s-maxage=3600, stale-while-revalidate=86400',
    /**
     * The menu bar. Half an hour, for the widget that ages first: the price. It is also the rate limiter for
     * the Ariston login (see services/heating.ts).
     */
    widgets: 'public, s-maxage=1800, stale-while-revalidate=3600',
    /** The menu bar with a widget missing: soon asked again, without a server for each visit until it is back. */
    partial: 'public, s-maxage=300, stale-while-revalidate=300',
    /** Bitcoin window. Short, because the page warns when its price is 30 minutes old. */
    bitcoin: 'public, s-maxage=300, stale-while-revalidate=300',
    /**
     * Errors are deliberately uncacheable. Caching a 500 would pin a transient upstream failure in
     * front of every visitor for the whole window.
     */
    error: 'no-store',
} as const;

/**
 * @description `fetch` with a hard timeout. Callers may pass their own `signal`; a caller-supplied
 * signal wins, on the assumption it is more specific than the default.
 * @param {string | URL} url - Absolute URL. No route builds this from user input.
 * @param {RequestInit} [init] - Standard fetch init.
 * @returns {Promise<Response>}
 */
export const fetchWithTimeout = async (url: string | URL, init: RequestInit = {}): Promise<Response> =>
    fetch(url, {
        ...init,
        signal: init.signal ?? AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

/**
 * @description The JSON of another server, checked. Throws when it answers an error or another shape, with a
 * message for the log that names the host and the field.
 */
export const fetchJson = async <Schema extends z.ZodMiniType>(
    url: string | URL,
    schema: Schema,
    init?: RequestInit
): Promise<z.infer<Schema>> => {
    const { host } = new URL(url);
    const response = await fetchWithTimeout(url, init);
    if (!response.ok) throw new Error(`${host} answered ${response.status}`);

    const parsed = schema.safeParse(await response.json());
    if (!parsed.success) throw new Error(`${host} did not match: ${describeIssues(parsed.error.issues)}`);
    return parsed.data;
};
