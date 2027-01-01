import useSWR from 'swr';
import createFetcher from '@/helpers/createFetcher';
import { widgetsSchema } from '../types/schemas';
import type { WidgetsData } from '../types/api';

const url = '/api/widgets';

const fetchWidgets = createFetcher(widgetsSchema, url);

export type WidgetState<Data> = {
    data: Data | undefined;
    error: Error | undefined;
    loading: boolean;
};

/**
 * One widget of the menu bar. All of them share the same request: SWR sends one for the key, whatever the
 * number of components that ask.
 *
 * `loading` also covers the server render, which has no request in flight: the HTML goes out without a number
 * instead of with a zero that reads as a real count.
 */
const useWidget = <Name extends keyof WidgetsData>(name: Name): WidgetState<NonNullable<WidgetsData[Name]>> => {
    const { data: widgets, error } = useSWR<WidgetsData, Error>(url, fetchWidgets, { dedupingInterval: 5000 });
    const data = widgets?.[name] ?? undefined;
    const failed = widgets && !data ? new Error(`${name} has no data`) : undefined;

    return { data, error: error ?? failed, loading: !widgets && !error };
};

export default useWidget;
