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

export * from '@testing-library/react';
export { customRender as render };
