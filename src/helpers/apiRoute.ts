import type { NextRequest } from 'next/server';
import { CACHE } from '@/helpers/http';

/** What went wrong with the request, in words that its author can read. Anything else thrown stays in the log. */
export class ApiError extends Error {
    readonly status: number;

    constructor(status: number, message: string) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

/**
 * The answer of every route of `src/app/api`: the data as JSON with its cache, or `{ error }` with none.
 *
 * Next answers the rest by itself: 405 to the methods a route does not export, HEAD and OPTIONS. There are no
 * CORS headers, so the browser only lets this site read the API.
 *
 * @param cache - One of the windows of `CACHE`.
 * @param read - Gives the data. Throw an `ApiError` to say what is wrong with the request.
 * @example export const GET = apiRoute(CACHE.price, readXrpPrice);
 */
export const apiRoute =
    (cache: string, read: (request: NextRequest) => unknown) =>
    async (request: NextRequest): Promise<Response> => {
        try {
            return Response.json(await read(request), { headers: { 'Cache-Control': cache } });
        } catch (error) {
            const isExpected = error instanceof ApiError;
            if (!isExpected) console.error('API error:', request.nextUrl.pathname, error);

            // Text from another server can hold an account id, or tell that a token stopped working.
            return Response.json(
                { error: isExpected ? error.message : 'Internal server error' },
                { status: isExpected ? error.status : 500, headers: { 'Cache-Control': CACHE.error } }
            );
        }
    };
