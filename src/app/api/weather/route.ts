import * as z from 'zod/mini';
import { ApiError, apiRoute } from '@/helpers/apiRoute';
import { citySchema } from '@/helpers/city';
import { CACHE } from '@/helpers/http';
import { readWeather } from '@/services/weather';

const MAX_CITIES = 5;

const citiesSchema = z.array(citySchema).check(z.minLength(1), z.maxLength(MAX_CITIES));

/** `?cities=limerick%2Bireland,vigo` */
export const GET = apiRoute(CACHE.weather, async ({ nextUrl }) => {
    const names = nextUrl.searchParams.get('cities')?.split(',') ?? [];
    const cities = citiesSchema.safeParse(names.map((name) => name.trim()).filter(Boolean));
    if (!cities.success) throw new ApiError(400, `cities has to be 1 to ${MAX_CITIES} city names`);

    const weather = await readWeather(cities.data);
    if (weather.length === 0) throw new ApiError(502, 'Weather service unavailable');
    return weather;
});
