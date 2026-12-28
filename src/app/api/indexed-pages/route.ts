import { apiRoute } from '@/helpers/apiRoute';
import { CACHE } from '@/helpers/http';
import { countIndexedPages } from '@/services/indexedPages';

export const GET = apiRoute(CACHE.slow, async () => ({ num: await countIndexedPages() }));
