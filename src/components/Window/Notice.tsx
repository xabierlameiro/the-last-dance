'use client';

import { useIntl } from 'react-intl';
import ControlButtons from '@/components/ControlButtons';
import { apps } from '@/constants/apps';
import { useWindow } from '@/context/windows';
import styles from '@/styles/error.module.css';
import WindowContent from './Content';

type Props = {
    messageId: string;
    /** The way out, when there is one. */
    action?: { messageId: string; onClick: () => void };
    /** For a part of a window that already has its title bar. */
    inset?: boolean;
};

/** @description What a window says when it can not show its page. */
const WindowNotice = ({ messageId, action, inset }: Props) => {
    const { formatMessage: f } = useIntl();
    const own = useWindow();

    const message = (
        <div className={styles.body} role="alert">
            <p>{f({ id: messageId })}</p>
            {action && (
                <button type="button" className={styles.action} onClick={action.onClick}>
                    {f({ id: action.messageId })}
                </button>
            )}
        </div>
    );

    return (
        <>
            {own?.isFront && (
                <>
                    <title>{f({ id: apps[own.app].nameId })}</title>
                    <meta name="robots" content="noindex" />
                </>
            )}
            {inset ? message : <WindowContent withPadding header={<ControlButtons />} body={message} />}
        </>
    );
};

export default WindowNotice;
