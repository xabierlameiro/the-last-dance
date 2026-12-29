import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import ControlButtons from '@/components/ControlButtons';
import { WindowsProvider } from '@/context/windows';
import { RouteProvider } from '@/navigation';
import WindowContent from './Content';
import WindowNotice from './Notice';
import Window from '.';

/** A window takes its place from what is around it, so the story gives it a desktop. */
export default {
    title: 'Windows / Window',
    component: Window,
    parameters: { nextjs: { navigation: { segments: ['settings'] } } },
    decorators: [
        (Story) => (
            <RouteProvider>
                <WindowsProvider>
                    <div style={{ position: 'relative', width: 760, height: 640 }}>
                        <Story />
                    </div>
                </WindowsProvider>
            </RouteProvider>
        ),
    ],
} as Meta<typeof Window>;

export const Primary: StoryObj<typeof Window> = {
    args: {
        app: 'settings',
        children: <WindowContent withPadding header={<ControlButtons />} body="Body" footer="Foot" />,
    },
};
export const Failed: StoryObj<typeof Window> = {
    args: { app: 'settings', children: <WindowNotice messageId="window.error.message" /> },
};
