import { ApiError, apiRoute } from '@/helpers/apiRoute';
import { CACHE } from '@/helpers/http';
import { isSafePagePath } from '@/helpers/slug';
import { analyticsCredentials, readAnalytics } from '@/services/analytics';

/** `?slug=/blog/nextjs/dark-theme`, or an empty one for the whole site. */
export const GET = apiRoute(CACHE.analytics, ({ nextUrl }) => {
    const slug = nextUrl.searchParams.get('slug') ?? '';
    if (!isSafePagePath(slug)) throw new ApiError(400, 'Invalid slug parameter');

    const credentials = analyticsCredentials();
    if (!credentials) {
        console.error('Missing ANALYTICS_CLIENT_EMAIL, ANALYTICS_PRIVATE_KEY or ANALYTICS_PROJECT_ID');
        throw new ApiError(500, 'Configuration error');
    }
    return readAnalytics(credentials, slug);
});
