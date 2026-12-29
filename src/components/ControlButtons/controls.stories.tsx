// Button.stories.js|jsx

import React from 'react';
import type { Meta, StoryFn } from '@storybook/react';
import { WindowContext } from '@/context/windows';
import ControlButtons from '.';

export default {
    /* 👇 The title prop is optional.
     * See https://storybook.js.org/docs/react/configure/overview#configure-story-loading
     * to learn how to generate automatic titles
     */
    title: 'Controls / Buttons',
    component: ControlButtons,
} as Meta<typeof ControlButtons>;

const none = () => undefined;

//👇 We create a “template” of how args map to rendering
const Template: StoryFn<typeof ControlButtons> = (args) => (
    <WindowContext
        value={{
            app: 'legal',
            isFront: true,
            href: undefined,
            close: none,
            minimise: none,
            toggleZoom: none,
            isZoomed: false,
        }}
    >
        <ControlButtons {...args} />
    </WindowContext>
);

// 👇 Each story then reuses that template
export const Primary = Template.bind({});

Primary.args = {
    withPadding: false,
};
