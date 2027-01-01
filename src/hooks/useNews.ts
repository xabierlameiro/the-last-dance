import useWidget, { type WidgetState } from './useWidget';
import type { NewsData } from '../types/api';

/** @param city - As the weather names it, e.g. "limerick+ireland". */
const useNews = (city: string): WidgetState<NewsData> => {
    const { data: cities, error, loading } = useWidget('news');
    const data = cities?.find((item) => item.city === city);
    const failed = cities && !data ? new Error(`No news of ${city}`) : undefined;

    return { data, error: error ?? failed, loading };
};

export default useNews;
