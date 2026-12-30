'use client';

import { catchError } from 'next/error';
import type { AppId } from '@/constants/apps';
import CrashNotice from './CrashNotice';
import Window from '.';

/**
 * @description Goes around each slot of the desktop: the layout of an app can fail before there is a window.
 * Not `error.tsx`, whose own code is one more file that a broken network does not bring.
 */
const SlotBoundary = catchError(({ app }: { app: AppId }, error) => (
    <Window app={app}>
        <CrashNotice {...error} />
    </Window>
));

export default SlotBoundary;
