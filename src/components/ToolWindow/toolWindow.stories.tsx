import React from 'react';
import type { Meta, StoryFn } from '@storybook/react';
import { BsBraces, BsListUl } from 'react-icons/bs';
import Window from '@/components/Window';
import { WindowsProvider } from '@/context/windows';
import { RouteProvider } from '@/navigation';
import ToolWindow from '.';

export default {
    title: 'Layout / ToolWindow',
    component: ToolWindow,
    parameters: { nextjs: { navigation: { segments: ['dotenv-codegen'] } } },
    decorators: [
        (Story) => (
            <RouteProvider>
                <WindowsProvider>
                    <div style={{ position: 'relative', width: 1020, height: 700 }}>
                        <Window app="dotenvCodegen">
                            <Story />
                        </Window>
                    </div>
                </WindowsProvider>
            </RouteProvider>
        ),
    ],
} as Meta<typeof ToolWindow>;

const Template: StoryFn<typeof ToolWindow> = (args) => <ToolWindow {...args} />;

export const Primary = Template.bind({});

Primary.args = {
    name: 'dotenv-codegen',
    messages: 'dotenvCodegen',
    version: '0.4.0',
    install: 'npx dotenv-codegen',
    sections: [
        { id: 'overview', labelId: 'dotenvCodegen.nav.overview', Icon: BsListUl },
        { id: 'run', labelId: 'dotenvCodegen.nav.run', Icon: BsBraces },
    ],
    initialSection: 'run',
    panels: { overview: 'Overview', run: 'Example run' },
    status: ['Left', 'Right'],
};
