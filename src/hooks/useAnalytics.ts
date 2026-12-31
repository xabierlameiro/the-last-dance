import React from 'react';
import useSWR from 'swr';
import { useLocale, usePublicPath, useRoute } from '@/navigation';
import { withLocale } from '@/helpers/locale';
import { appOf } from '@/constants/apps';
import { useWindow } from '@/context/windows';
import createFetcher from '@/helpers/createFetcher';
import useWidget from './useWidget';
import { analyticsSchema } from '../types/schemas';
import type { AnalyticsData } from '../types/api';

const initialValues: AnalyticsData = {
    pageViews: 0,
    newUsers: 0,
};

/**
 * SDD-L07: `error` was declared `boolean` here and in every sibling hook. SWR types its response as
 * `SWRResponse<Data, Error>` with `Error` defaulting to `any` when only the first generic is given,
 * and `any` assigns to `boolean` without complaint. So the declaration said boolean, an `Error`
 * object flowed, and every widget could show only one undifferentiated error icon — a boolean cannot
 * express anything else.
 */
type ReturnType = {
    data: AnalyticsData;
    error: Error | undefined;
    loading: boolean;
};

const fetchAnalytics = createFetcher(analyticsSchema, '/api/analytics');

/** @param all - The totals of the site, which come with the rest of the menu bar, instead of those of the page. */
const useAnalytics = (all?: boolean): ReturnType => {
    const site = useWidget('analytics');
    const path = usePublicPath();
    const locale = useLocale();
    const own = useWindow();
    const page = appOf(useRoute());
    // The window of another page keeps its own.
    const slug = own?.href && own.app !== page ? (own.href.split('#')[0] ?? '') : withLocale(path, locale);

    const memoUrl = React.useMemo(() => {
        return all ? null : `/api/analytics?${new URLSearchParams({ slug })}`;
    }, [all, slug]);

    const { data, error, isLoading } = useSWR<AnalyticsData, Error>(memoUrl, fetchAnalytics, {
        fallback: initialValues,
        fallbackData: initialValues,
        dedupingInterval: 5000,
    });

    if (all) return { ...site, data: site.data ?? initialValues };

    return {
        data: data ?? initialValues,
        error,
        loading: isLoading,
    };
};

export default useAnalytics;
