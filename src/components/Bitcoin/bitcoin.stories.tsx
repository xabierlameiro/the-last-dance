import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import fixture from '../../../e2e/visual/fixtures/bitcoin.json';
import { bitcoinSnapshotSchema } from '../../types/bitcoin';
import Window from '../Window';
import { WindowsProvider } from '../../context/windows';
import { RouteProvider } from '../../navigation';
import Bitcoin from '.';

/** The figures are invented. */
const snapshot = bitcoinSnapshotSchema.parse(fixture);

export default {
    title: 'Windows / Bitcoin',
    component: Bitcoin,
    parameters: { nextjs: { navigation: { segments: ['bitcoin'] } } },
    decorators: [
        (Story) => (
            <RouteProvider>
                <WindowsProvider>
                    <div style={{ position: 'relative', width: 1120, height: 700 }}>
                        <Window app="bitcoin">
                            <Story />
                        </Window>
                    </div>
                </WindowsProvider>
            </RouteProvider>
        ),
    ],
} as Meta<typeof Bitcoin>;

export const Primary: StoryObj<typeof Bitcoin> = { args: { snapshot, late: false } };
export const Late: StoryObj<typeof Bitcoin> = { args: { snapshot, late: true } };
export const WithoutReadings: StoryObj<typeof Bitcoin> = { args: { snapshot: null, late: false } };
