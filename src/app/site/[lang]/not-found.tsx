import ErrorPage from '@/views/error';

/** For a `notFound()` in a page. An unknown URL does not get here: see `siteRewrites`. */
const NotFound = () => <ErrorPage status="404" />;

export default NotFound;
