import { NextRequest } from 'next/server';

type Handler = (request: NextRequest) => Promise<Response>;

/** Calls a route handler as Next does. Outside `__tests__`, where jest takes every file for a suite. */
export const ask = (GET: Handler, path = '/api') => GET(new NextRequest(new URL(path, 'https://xabierlameiro.com')));

export const cacheOf = (response: Response) => response.headers.get('cache-control');
