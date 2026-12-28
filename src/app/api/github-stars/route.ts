import { apiRoute } from '@/helpers/apiRoute';
import { CACHE } from '@/helpers/http';
import { readRepositoryStats } from '@/services/github';

export const GET = apiRoute(CACHE.slow, readRepositoryStats);
