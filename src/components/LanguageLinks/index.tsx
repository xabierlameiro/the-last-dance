import { useIntl } from 'react-intl';
import { localeNames, locales } from '@/constants/site';
import { useWindows } from '@/context/windows';
import { Link, useLocale } from '@/navigation';
import styles from './languagelinks.module.css';

/**
 * @description The home in each language, as links. `LangSelect` changes the language with a script, so a
 * crawler that starts at the home had no way into the Spanish and the Galician pages.
 * @returns {JSX.Element}
 */
const LanguageLinks = () => {
    const { formatMessage: f } = useIntl();
    const current = useLocale();
    const { changeLanguage } = useWindows();

    return (
        <nav className={styles.languages} aria-label={f({ id: 'settings.lang' })}>
            {locales.map((locale) => (
                <Link
                    key={locale}
                    href="/"
                    locale={locale}
                    hrefLang={locale}
                    lang={locale}
                    prefetch={false}
                    onNavigate={(event) => {
                        event.preventDefault();
                        if (locale !== current) void changeLanguage(locale, '/');
                    }}
                    aria-current={locale === current ? 'page' : undefined}
                >
                    {localeNames[locale]}
                </Link>
            ))}
        </nav>
    );
};

export default LanguageLinks;
