import { useWindows } from '@/context/windows';
import { useLocale, usePublicPath } from '@/navigation';
import { useIntl } from 'react-intl';
import React from 'react';
import styles from './langselect.module.css';
import { localeNames, locales } from '@/constants/site';

/** The page mounts again in the new language, and the reader was on the selector. */
let hadFocus = false;

const returnFocus = (select: HTMLSelectElement | null) => {
    // Also called without it, when the old page leaves.
    if (!select) return;
    if (hadFocus) select.focus();
    hadFocus = false;
};

/**
 * @example
 *     <LangSelect />;
 *
 * @returns {JSX.Element}
 */
const LangSelect = () => {
    const { formatMessage: f } = useIntl();
    const { changeLanguage } = useWindows();
    const locale = useLocale();
    const path = usePublicPath();

    // The pages in the new language take a moment.
    const [chosen, setChosen] = React.useState(locale);

    const handleSelectChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
        const picked = locales.find((key) => key === e.target.value);
        if (!picked) return;
        hadFocus = document.activeElement === e.target;
        setChosen(picked);
        if (!(await changeLanguage(picked, path))) setChosen(locale);
    };

    return (
        <div className={styles.lang_container} data-testid="lang-select">
            <label className={styles.lang_label} htmlFor="lang">
                {f({ id: 'settings.lang.preferred' })}
            </label>
            <select
                id="lang"
                ref={returnFocus}
                name="lang"
                className={styles.lang_select}
                size={locales.length}
                value={chosen}
                onChange={handleSelectChange}
            >
                {locales.map((key) => (
                    <option key={key} value={key}>
                        {localeNames[key]}
                    </option>
                ))}
            </select>
        </div>
    );
};

export default LangSelect;
