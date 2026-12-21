import Dialog from '@/components/Dialog';
import VisibilityManager from '@/components/VisibilityManager';
import { useDialog } from '@/context/dialog';
import { useIntl } from 'react-intl';
import { MDXRemote, type MDXRemoteProps } from 'next-mdx-remote';
import { components } from '@/helpers/mdxjs';
import { serializePath } from '@/helpers/mdx';
import SEO from '@/components/SEO';
import Head from 'next/head';
import path from 'path';
import styles from './home.module.css';
import CodeFirstPaint from '@/components/CodeFirstPaint';
import { authorAlternateName } from '@/constants/site';

type Props = {
    content: {
        desktop: {
            compiledSource: string;
        };
        mobile: {
            compiledSource: string;
        };
    };
};

// Tipo correcto para MDX components
type MDXComponents = NonNullable<MDXRemoteProps['components']>;

// The terminal is the first thing on screen, so its code is painted in the server HTML too.
const homeComponents = { ...components, CH: { ...components.CH, Code: CodeFirstPaint } } as MDXComponents;

const Home = ({ content }: Props) => {
    const { open } = useDialog();
    const { formatMessage: f } = useIntl();

    return (
        <>
            <SEO
                meta={{
                    title: f({ id: 'home.seo.title' }),
                    description: f({ id: 'home.seo.description' }),
                }}
            />
            {/* Person/WebSite JSON-LD lives once in _document (SDD-002 D4) — no per-page copies.
                ProfilePage belongs here and only here: /about used to carry it, but the bio,
                experience and contact details are the three tabs of this page's editor window,
                so this URL is the entity page. It must not move to _document, which would claim
                every URL on the site is the profile. */}
            <Head>
                <script
                    data-testid="profilepage-jsonld"
                    type="application/ld+json"
                    key="profilepage-jsonld"
                    // skipcq: JS-0440 - dangerouslySetInnerHTML is safe here for JSON-LD structured data
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'ProfilePage',
                            '@id': `${process.env.NEXT_PUBLIC_DOMAIN}/#profilepage`,
                            url: process.env.NEXT_PUBLIC_DOMAIN,
                            mainEntity: { '@id': `${process.env.NEXT_PUBLIC_DOMAIN}/#person` },
                        }),
                    }}
                />
            </Head>
            {/* SDD-L05: this page rendered with no heading at all, so heading navigation found
                nothing and the document had no programmatic title. The window chrome is the visual
                title in this design, so the <h1> is visually hidden rather than bolted on. */}
            <h1 className="visuallyHidden">{f({ id: 'home.seo.title' })}</h1>
            {/* The profile photo, in the DOM so it is an <img> crawlers can find, the same file as the
                Person JSON-LD `image`. Hidden on purpose: the design shows no photo. Google may give a
                hidden image little or no weight; this is a deliberate trade-off, not a guarantee. A
                plain <img> rather than next/image so the URL matches the structured data exactly. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- must keep the exact JSON-LD URL */}
            <img
                className={styles.profilePhoto}
                src="/xabier-lameiro-cardama.jpg"
                alt={authorAlternateName}
                width={1000}
                height={1000}
                loading="lazy"
                decoding="async"
            />
            <Dialog
                className="home"
                modalMode
                fitContent
                open={open}
                body={
                    <>
                        <div className={styles.mobileEditor}>
                            <VisibilityManager hideOnDesktop hideOnTablet>
                                <MDXRemote
                                    {...content.mobile}
                                    components={homeComponents}
                                    frontmatter={undefined}
                                    scope={{}}
                                />
                            </VisibilityManager>
                        </div>
                        <div className={styles.desktopEditor}>
                            <VisibilityManager hideOnMobile>
                                <MDXRemote
                                    {...content.desktop}
                                    components={homeComponents}
                                    frontmatter={undefined}
                                    scope={{}}
                                />
                            </VisibilityManager>
                        </div>
                    </>
                }
            />
        </>
    );
};

export const getStaticProps = async (params: { locale: string }) => {
    const { locale } = params;
    const HOME_PATH = path.join(process.cwd(), 'data/home');
    const desktop = await serializePath(HOME_PATH, `desktop.${locale}.mdx`);
    const mobile = await serializePath(HOME_PATH, `mobile.${locale}.mdx`);

    return {
        props: {
            content: {
                desktop,
                mobile,
            },
        },
    };
};

export default Home;
