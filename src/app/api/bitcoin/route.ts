import { ApiError, apiRoute } from '@/helpers/apiRoute';
import { CACHE } from '@/helpers/http';
import { fetchSnapshot } from '@/services/bitcoin';

export const GET = apiRoute(CACHE.bitcoin, async () => {
    const snapshot = await fetchSnapshot();
    if (!snapshot) throw new ApiError(503, 'Not configured');
    return snapshot;
});
