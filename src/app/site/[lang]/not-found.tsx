'use client';

import React from 'react';

// Every page carries this component, and almost none shows it. `next/dynamic` weighs more than it saves.
const ErrorPage = React.lazy(() => import('@/views/error'));

/** For a `notFound()` in a page. An unknown URL does not get here: see `siteRewrites`. */
const NotFound = () => (
    <React.Suspense>
        <ErrorPage status="404" />
    </React.Suspense>
);

export default NotFound;
