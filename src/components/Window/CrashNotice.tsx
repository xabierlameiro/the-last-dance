'use client';

import type { ErrorInfo } from 'next/error';
import WindowNotice from './Notice';

/** Its own code did not arrive. The browser keeps the failure, so rendering again gives the same error. */
const isMissingChunk = (error: unknown) => error instanceof Error && error.name === 'ChunkLoadError';

const CrashNotice = ({ error, retry, inset }: Pick<ErrorInfo, 'error' | 'retry'> & { inset?: boolean }) => (
    <WindowNotice
        inset={inset}
        messageId="window.error.message"
        action={
            isMissingChunk(error)
                ? { messageId: 'window.error.reload', onClick: () => window.location.reload() }
                : { messageId: 'window.error.retry', onClick: () => retry() }
        }
    />
);

export default CrashNotice;
