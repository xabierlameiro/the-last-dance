'use client';

import { useIntl } from 'react-intl';
import styles from './controls.module.css';
import { BiX, BiMinus, BiExpandAlt } from 'react-icons/bi';
import { useWindow } from '@/context/windows';
import { clx } from '@/helpers';

type Props = {
    withPadding?: boolean;
};

/**
 * @description The close, minimise and zoom buttons of the window around. What a window can not do is disabled.
 * @example
 *     <ControlButtons />;
 *
 * @param {boolean} withPadding - If true, the container will have padding
 * @returns {JSX.Element}
 */
const ControlButtons = ({ withPadding }: Props) => {
    const { formatMessage: f } = useIntl();
    const own = useWindow();

    return (
        /**
         * SDD-L05. These were three `<div onClick>` with no role, no tabIndex and no key handler, so
         * every window on the site could only be closed or minimised with a mouse. On the blog and legal
         * pages the close control is the only way out of the full-screen reading panel.
         *
         * Real `<button>`s now, which brings the accessible name, the role, keyboard activation and the
         * focus ring for free. `disabled` is the attribute rather than a CSS class: the old
         * `.ch_frame_button_disabled { pointer-events: none }` only stopped the mouse, leaving the
         * handler live for keyboard and programmatic activation.
         *
         * The labels were also hardcoded English ("Close"/"Minimise"/"Maximise") on a trilingual site.
         */
        <div data-testid="controls" className={clx(styles.ch_frame_buttons, withPadding ? styles.withPadding : '')}>
            <button
                type="button"
                onClick={own?.close}
                data-testid="close"
                aria-label={f({ id: 'controls.close' })}
                className={clx(styles.ch_frame_button, styles.ch_frame_button_left)}
            >
                <BiX aria-hidden="true" />
            </button>
            <button
                type="button"
                data-testid="minimise"
                onClick={own?.minimise}
                disabled={!own?.minimise}
                aria-label={f({ id: 'controls.minimise' })}
                className={clx(styles.ch_frame_button, styles.ch_frame_button_middle)}
            >
                <BiMinus aria-hidden="true" />
            </button>
            <button
                type="button"
                data-testid="maximise"
                onClick={own?.toggleZoom}
                disabled={!own?.toggleZoom}
                aria-label={f({ id: own?.isZoomed ? 'controls.restore' : 'controls.maximise' })}
                className={clx(styles.ch_frame_button, styles.ch_frame_button_right)}
            >
                <BiExpandAlt aria-hidden="true" />
            </button>
        </div>
    );
};

export default ControlButtons;
