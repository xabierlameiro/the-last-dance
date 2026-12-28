import { ApiError, apiRoute } from '@/helpers/apiRoute';
import { citySchema } from '@/helpers/city';
import { CACHE } from '@/helpers/http';
import { readCityNews } from '@/services/news';

/** `?city=limerick%2Bireland` */
export const GET = apiRoute(CACHE.news, ({ nextUrl }) => {
    const city = citySchema.safeParse(nextUrl.searchParams.get('city'));
    if (!city.success) throw new ApiError(400, 'city has to be a city name');
    return readCityNews(city.data);
});
