import 'server-only';
import devConsole from '@/helpers/console';
import { fetchJson } from '@/helpers/http';
import { forecastSchema, geocodingSchema } from '../types/upstream';
import type { WeatherData } from '../types/api';

// Minimal WMO weather-code → description map, used as the image alt / name.
const WEATHER_CODE_TEXT: Record<number, string> = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    99: 'Thunderstorm with heavy hail',
};

// WMO weather-code → local icon under public/weather/ (SDD-001: no remote image hosts involved).
const WEATHER_CODE_ICON: Record<number, string> = {
    0: 'sun',
    1: 'sun',
    2: 'partly-cloudy',
    3: 'cloud',
    45: 'fog',
    48: 'fog',
    51: 'drizzle',
    53: 'drizzle',
    55: 'drizzle',
    61: 'rain',
    63: 'rain',
    65: 'rain',
    71: 'snow',
    73: 'snow',
    75: 'snow',
    80: 'showers',
    81: 'showers',
    82: 'showers',
    95: 'storm',
    96: 'storm',
    99: 'storm',
};

const emptyWeather = (city: string): WeatherData => ({
    city,
    name: null,
    precipitation: null,
    humidity: null,
    windSpeed: null,
    grades: null,
    imageUrl: undefined,
});

/**
 * The weather now in a city, from Open-Meteo, which is free and needs no key. The name arrives as
 * "limerick+ireland" and only its first part is looked up.
 */
const readCityWeather = async (city: string): Promise<WeatherData> => {
    const geocodingUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
    geocodingUrl.search = new URLSearchParams({
        name: (city.split('+')[0] ?? city).trim(),
        count: '1',
        language: 'en',
        format: 'json',
    }).toString();
    const [place] = (await fetchJson(geocodingUrl, geocodingSchema)).results ?? [];
    if (!place) {
        devConsole.warn(`No geocoding result for city: ${city}`);
        return emptyWeather(city);
    }

    const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
    forecastUrl.search = new URLSearchParams({
        latitude: String(place.latitude),
        longitude: String(place.longitude),
        current: 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code',
    }).toString();
    const { current } = await fetchJson(forecastUrl, forecastSchema);
    if (!current) {
        devConsole.warn(`No forecast data for city: ${city}`);
        return emptyWeather(city);
    }

    const icon = WEATHER_CODE_ICON[current.weather_code];
    return {
        city,
        name: WEATHER_CODE_TEXT[current.weather_code] ?? null,
        grades: `${Math.round(current.temperature_2m)}`,
        precipitation: `${current.precipitation} mm`,
        humidity: `${current.relative_humidity_2m}%`,
        windSpeed: `${Math.round(current.wind_speed_10m)} km/h`,
        imageUrl: icon && `/weather/${icon}.svg`,
    };
};

/** The weather of the cities that answered: one that fails goes to the log and does not take the others away. */
export const readWeather = async (cities: string[]): Promise<WeatherData[]> => {
    const settled = await Promise.allSettled(cities.map(readCityWeather));
    return settled.flatMap((result) => {
        if (result.status === 'fulfilled') return [result.value];
        console.error('Weather:', result.reason);
        return [];
    });
};
