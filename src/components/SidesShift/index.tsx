import styles from './sides.module.css';
import { TfiMinus } from 'react-icons/tfi';
import { clx } from '@/helpers';

type Props = {
    handleClick: () => void;
    /** Accessible name, since the icon carries no text. */
    label: string;
    /** Whether the panel this grabber controls is currently open, forwarded as aria-expanded. */
    expanded?: boolean;
    /** For the caller to say in which windows there is something to open. */
    className?: string;
};

/**
 * @example
 *     <SidesShift handleClick={toggle} label="Show posts" expanded={open} />;
 *
 * @param {function} handleClick - Opens and closes the panel
 * @param {string} label - Accessible name
 * @param {boolean} expanded - Panel open state, forwarded as aria-expanded
 * @returns {JSX.Element}
 */
const SidesShift = ({ handleClick, label, expanded, className }: Props) => (
    /**
     * SDD-L05. This was a bare `<svg onClick>`, so the grabber that *looks* like the affordance for the
     * side panels was not focusable, had no role and no accessible name, and the only gesture that worked
     * was `onTouchStart` on the panel itself, which no keyboard or mouse user can perform.
     */
    <button
        type="button"
        data-testid="sides-shift"
        className={clx(styles.grabber, className)}
        onClick={handleClick}
        aria-label={label}
        aria-expanded={expanded}
    >
        <TfiMinus className={styles.line} aria-hidden="true" />
    </button>
);

export default SidesShift;
