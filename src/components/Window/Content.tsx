import type React from 'react';
import { clx } from '@/helpers';
import styles from './window.module.css';

type Props = {
    ref?: React.Ref<HTMLDivElement>;
    header?: React.ReactNode;
    body?: React.ReactNode;
    footer?: React.ReactNode;
    withPadding?: boolean;
    className?: string;
};

/** @description The rows inside a window: its title bar, what scrolls and what stays at the bottom. */
const WindowContent = ({ ref, header, body, footer, withPadding, className }: Props) => (
    <div ref={ref} className={clx(styles.content, withPadding ? styles.padding : '', className)}>
        <header data-testid="dialog-header">{header}</header>
        <div className={styles.body} data-testid="dialog-body">
            {body}
        </div>
        <footer data-testid="dialog-footer">{footer}</footer>
    </div>
);

export default WindowContent;
