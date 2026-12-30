import { render } from '@testing-library/react';
import fetchMock from 'jest-fetch-mock';
import '@testing-library/jest-dom';
import React from 'react';

fetchMock.enableMocks();

const { __defaults, ...mocks } = require('next/navigation');
beforeEach(() => {
    Object.entries(__defaults).forEach(([name, value]) => mocks[name].mockImplementation(value));
});

const AllTheProviders = ({ children }) => {
    return React.createElement(React.Fragment, null, children);
};
const customRender = (ui, options) => render(ui, { wrapper: AllTheProviders, ...options });

/**
 * A page in the window of its app, with the app as the open page. The mocks above apply to what these modules
 * import, so they are read when a test asks for them.
 */
const SEGMENTS = { home: [], error: ['not-found-page'] };
export const inWindow = (app, page) => {
    const { apps } = require('@/constants/apps');
    const { WindowsProvider } = require('@/context/windows');
    const { RouteProvider } = require('@/navigation');
    const { default: Window } = require('@/components/Window');
    mocks.useSelectedLayoutSegments.mockReturnValue(SEGMENTS[app] ?? apps[app].route.split('/').slice(1));

    return (
        <RouteProvider>
            <WindowsProvider>
                <Window app={app}>{page}</Window>
            </WindowsProvider>
        </RouteProvider>
    );
};

export * from '@testing-library/react';
export { customRender as render };
