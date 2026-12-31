import { apiRoute } from '@/helpers/apiRoute';
import { CACHE } from '@/helpers/http';
import { isComplete, readWidgets } from '@/services/widgets';

/** Everything the menu bar shows, in one answer. */
export const GET = apiRoute((widgets) => (isComplete(widgets) ? CACHE.widgets : CACHE.partial), readWidgets);
