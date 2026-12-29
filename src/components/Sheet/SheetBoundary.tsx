'use client';

import { catchError, type ErrorInfo } from 'next/error';
import CrashNotice from '@/components/Window/CrashNotice';
import { appOf, appOfLink } from '@/constants/apps';
import { usePublicPath, useRoute } from '@/navigation';
import Sheet from '.';

/** The slot keeps the broken page after leaving it: there is a sheet only while the address is not the one below. */
const BrokenSheet = (info: ErrorInfo) => {
    const path = usePublicPath().split('?')[0] ?? '/';
    const below = appOf(useRoute());
    const app = appOfLink(path);
    if (!app || app === below) return null;

    return (
        <Sheet app={app} path={path}>
            <CrashNotice {...info} inset />
        </Sheet>
    );
};

/** @description Goes around the slot of the sheets, so that one that fails does not take the windows with it. */
const SheetBoundary = catchError((_: object, error) => <BrokenSheet {...error} />);

export default SheetBoundary;
