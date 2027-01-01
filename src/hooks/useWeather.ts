import useWidget from './useWidget';

const useWeather = () => useWidget('weather');

export default useWeather;
export type { WeatherData } from '../types/api';
