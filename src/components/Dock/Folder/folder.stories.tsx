import React from 'react';
import Folder from '.';
import { tools } from '@/constants/navMenu';
import { WindowsProvider } from '@/context/windows';
import toolsIcon from '../../../assets/menu/tools.webp';

export default {
    title: 'Dock / Tools folder',
    component: Folder,
};

/*
 * The panel opens upwards, against the Dock's own bottom edge, so the story leaves room below it.
 */
export const Primary = () => (
    <WindowsProvider>
        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 200 }}>
            <Folder label="Tools" img={toolsIcon} tools={tools} />
        </div>
    </WindowsProvider>
);
