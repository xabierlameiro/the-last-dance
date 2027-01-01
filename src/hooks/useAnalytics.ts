import { useLocale, usePublicPath, useRoute } from '@/navigation';
import { withLocale } from '@/helpers/locale';
import { appOf } from '@/constants/apps';
import { useWindow } from '@/context/windows';
import useWidget, { type WidgetState } from './useWidget';
import type { AnalyticsData } from '../types/api';

const initialValues: AnalyticsData = {
    pageViews: 0,
    newUsers: 0,
};

/** @param all - The totals of the site, instead of the views of the page. */
const useAnalytics = (all?: boolean): WidgetState<AnalyticsData> & { data: AnalyticsData } => {
    const site = useWidget('analytics');
    const posts = useWidget('postViews');
    const path = usePublicPath();
    const locale = useLocale();
    const own = useWindow();
    const page = appOf(useRoute());
    if (all) return { ...site, data: site.data ?? initialValues };

    // The window of another page keeps its own.
    const href = own?.href && own.app !== page ? own.href : withLocale(path, locale);
    const [slug = ''] = href.split(/[?#]/);
    return { ...posts, data: { ...initialValues, pageViews: posts.data?.[slug] ?? 0 } };
};

export default useAnalytics;
