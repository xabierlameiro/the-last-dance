'use client';

import React from 'react';
import styles from '@/styles/settings.module.css';
import { useIntl } from 'react-intl';
import SEO from '@/components/SEO';
import Avatar from '@/components/Avatar';
import LangSelect from '@/components/LangSelect';
import SearchInput from '@/components/SearchInput';
import WindowContent from '@/components/Window/Content';
import IconWithName from '@/components/IconWithName';
import ControlButtons from '@/components/ControlButtons';
import NavigationArrows from '@/components/NavigationArrows';
import { siteName } from '@/constants/site';
import GridLayoutControl from '@/components/GridLayoutControl';
import useDarkMode from '@/hooks/useDarkMode';
import { useWindows } from '@/context/windows';
import avatar from '../assets/settings/avatar.webp';
import langIcon from '../assets/settings/lang.webp';
import themeIcon from '../assets/settings/theme.webp';

const toggleHandler = (toggleLang: () => void) => () => toggleLang();

const Header = ({ lang, toggleLang }: { lang: boolean; toggleLang: () => void }) => {
    const { formatMessage: f } = useIntl();
    return (
        <header className={styles.header}>
            <ControlButtons />
            <NavigationArrows
                disabledRight={lang}
                disabledLeft={!lang}
                onClickLeft={toggleHandler(toggleLang)}
                onClickRight={toggleHandler(toggleLang)}
            />
            <GridLayoutControl routeName={f({ id: 'settings.title' })} />
            <SearchInput placeHolderText={f({ id: 'settings.search' })} />
        </header>
    );
};

const Content = ({ lang, toggleLang }: { lang: boolean; toggleLang: () => void }) => {
    const { formatMessage: f } = useIntl();
    const {
        theme,
        scheme: { dark },
        toggleTheme,
    } = useDarkMode();

    if (lang)
        return (
            <>
                <div className={styles.lang}>
                    <IconWithName
                        horizontal
                        icon={langIcon}
                        alt={f({ id: 'settings.langAlt' })}
                        name={f({ id: 'settings.lang.description' })}
                    />
                    <LangSelect />
                </div>
            </>
        );

    return (
        <div className={styles.container}>
            <div className={styles.content}>
                <Avatar
                    img={avatar}
                    name={siteName}
                    alt={f({ id: 'settings.avatar' })}
                    description={f({ id: 'settings.desc' })}
                />
            </div>
            <section className={styles.confg}>
                <IconWithName
                    icon={langIcon}
                    alt={f({ id: 'settings.langAlt' })}
                    name={f({ id: 'settings.lang' })}
                    onClick={toggleHandler(toggleLang)}
                />
                <IconWithName
                    icon={themeIcon}
                    // SDD-L05: this used to be `settings.langAlt` — the *language* setting's alt text on
                    // the theme icon. Empty is correct anyway: the adjacent `name` already labels the
                    // control, so a described icon would just repeat it.
                    alt=""
                    name={f({ id: theme === dark ? 'settings.dark' : 'settings.light' })}
                    onClick={toggleTheme}
                    // Announces on/off rather than leaving a screen-reader user to infer it from the label.
                    pressed={theme === dark}
                />
            </section>
            <section className={styles.confg}></section>
        </div>
    );
};

/**
 * A change of language mounts the page again, so the open panel is kept out of it. In a module and not in
 * the URL, because the panel is not a place anybody should land on.
 */
let panelOpen = false;

const Settings = () => {
    const { formatMessage: f } = useIntl();
    const isClosing = useWindows().statusOf('settings') === 'closed';
    const [lang, setLang] = React.useState(() => panelOpen);

    React.useEffect(() => {
        // Closed, it starts again. Behind another window, it stays as it is.
        panelOpen = lang && !isClosing;
        return () => {
            // The next page is already in the address bar here.
            if (!window.location.pathname.endsWith('/settings')) panelOpen = false;
        };
    }, [lang, isClosing]);

    const toggleLang = () => setLang(!lang);

    return (
        <>
            <SEO
                meta={{
                    title: f({ id: 'settings.seo.title' }),
                    description: f({ id: 'settings.seo.description' }),
                    // SDD-L04: both this page and /settings were indexed by Google while being
                    // excluded from the sitemap — content-free UI demos ranking under the brand and
                    // diluting site-quality signals. /survey already did this correctly, so the
                    // pattern existed and these two just never got it.
                    noindex: true,
                }}
            />
            <WindowContent
                body={<Content lang={lang} toggleLang={toggleLang} />}
                header={<Header lang={lang} toggleLang={toggleLang} />}
            />
        </>
    );
};

export default Settings;
