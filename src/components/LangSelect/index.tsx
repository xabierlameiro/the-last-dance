import { useLocale, useNavigate, usePublicPath } from '@/navigation';
import { useIntl } from 'react-intl';
import React from 'react';
import styles from './langselect.module.css';
import { messages } from '../../../src/intl/translations';

/**
 * @example
 *     <LangSelect />;
 *
 * @returns {JSX.Element}
 */
const LangSelect = () => {
    const { formatMessage: f } = useIntl();
    const navigate = useNavigate();
    const locale = useLocale();
    const path = usePublicPath();

    const handleLanguageChange = React.useCallback(
        (newLocale: string) => {
            navigate.push(path, newLocale);
        },
        [navigate, path],
    );

    const handleSelectChange = React.useCallback(
        (e: React.ChangeEvent<HTMLSelectElement>) => {
            handleLanguageChange(e.target.value);
        },
        [handleLanguageChange],
    );

    return (
        <div className={styles.lang_container} data-testid="lang-select">
            <label className={styles.lang_label} htmlFor="lang">
                {f({ id: 'settings.lang.preferred' })}
            </label>
            <select
                id="lang"
                name="lang"
                className={styles.lang_select}
                size={Object.keys(messages).length}
                value={locale}
                onChange={handleSelectChange}
            >
                {Object.entries(messages).map(([key, value]) => {
                    return (
                        <option key={key} value={key}>
                            {value.language}
                        </option>
                    );
                })}
            </select>
        </div>
    );
};

export default LangSelect;
