import { ApiError, apiRoute } from '@/helpers/apiRoute';
import { CACHE } from '@/helpers/http';
import { heatingCredentials, readHeating } from '@/services/heating';

export const GET = apiRoute(CACHE.heating, () => {
    const credentials = heatingCredentials();
    if (!credentials) {
        console.error('Missing HEATING_CREDENTIALS, or ARISTON_USER and ARISTON_PASSWORD');
        throw new ApiError(500, 'Configuration error');
    }
    return readHeating(credentials);
});
