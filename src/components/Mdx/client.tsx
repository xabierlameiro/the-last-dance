'use client';

import type React from 'react';
import dynamic from 'next/dynamic';
import * as CodeHike from '@code-hike/mdx/dist/components.cjs.js';
import { default as CButtons } from '@/components/ControlButtons';
import VisibilityManager from '@/components/VisibilityManager';
import Loading from '@/components/RenderManager/Loading';
import { useDialog } from '@/context/dialog';

/**
 * The parts of an MDX document that run in the browser. One export each, because the server can not read
 * inside an object that comes from a client module, and `CH` is one.
 */
export const Code = CodeHike.Code;

type Annotation = 'box' | 'bg' | 'label' | 'link' | 'mark' | 'withClass';
// Code Hike types them as any MDX component, or none.
const annotations = CodeHike.annotations as unknown as Record<Annotation, React.ComponentType>;
export const Box = annotations.box;
export const Background = annotations.bg;
export const Label = annotations.label;
export const CodeLink = annotations.link;
export const Mark = annotations.mark;
export const WithClass = annotations.withClass;

const Adsense = dynamic(() => import('@/components/GoogleAdsense'), { ssr: false, loading: () => <Loading /> });

export const GoogleAdsense = () => (
    <VisibilityManager hideOnDesktop hideOnTablet>
        <div
            style={{
                display: 'grid',
                margin: '0 auto',
                minHeight: 'auto',
                overflow: 'hidden',
            }}
        >
            <Adsense slot="6172794554" />
        </div>
    </VisibilityManager>
);

export const ControlButtons = () => {
    const { dispatch } = useDialog();
    const closeHandler = () => dispatch({ type: 'close' });
    return <CButtons disabled withPadding onClickClose={closeHandler} onClickMinimise={closeHandler} />;
};
