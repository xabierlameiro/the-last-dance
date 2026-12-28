import { apiRoute } from '@/helpers/apiRoute';
import { CACHE } from '@/helpers/http';
import { readXrpPrice } from '@/services/xrp';

export const GET = apiRoute(CACHE.price, readXrpPrice);
